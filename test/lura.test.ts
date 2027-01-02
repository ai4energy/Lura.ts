import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import test from "node:test";
import {
  ALLOWED_FLUIDS,
  CANONICAL_SOLVERS,
  ESML_SPEC_VERSION,
  ESML_V3_NS,
  ESML_V3_SCHEMA,
  LURA_VERSION,
  LuraLibrary,
  LuraLibraryError,
  Model,
  Project,
  inferTypeFromUnit,
  normalizeSolverName,
  normalizeUnit,
  propsExpr,
  resolveEsmlHost,
  runJob,
  runRemoteEsml,
  stripObservableKey,
  toStudioCatalogEntry,
  verifySha256,
  type EsmlSolverName,
  type Layout3nfJson,
  type LibraryCatalogData,
  type StudioCatalogEntry,
  type Visual3nfFileV2,
  type VisualVocabV2,
} from "../src/index.ts";

function assertElementOrder(xml: string, markers: string[], context: string): void {
  let prevIdx = -1;
  let prevMarker = "";
  for (const marker of markers) {
    const idx = xml.indexOf(marker, prevIdx + 1);
    assert.ok(
      idx >= 0,
      prevMarker
        ? `${context} 违反 Canonical XSD sequence 顺序：在 "${prevMarker}" (${prevIdx}) 之后未找到 "${marker}"`
        : `${context} 缺少必需元素/标记：${marker}`,
    );
    prevIdx = idx;
    prevMarker = marker;
  }
}

test("Model emits valid ESML-T & canonical ESML v3 XML with official xmlns and XSD containers", () => {
  const m = new Model("HeaterBalance")
    .param("P_in", 1.2, "MPa")
    .param("dP", 150, "kPa")
    .var("P_out", 1.0, { unit: "MPa" })
    .equation("P_out = P_in - dP")
    .task({ name: "design_point", kind: "steady" });

  const esml = m.toEsml();
  assert.match(esml, /esml HeaterBalance version "3\.0\.1"/);
  assert.match(esml, /param P_in : Pressure \[MPa\] = 1\.2/);
  assert.match(esml, /param dP : Pressure \[kPa\] = 150/);
  assert.match(esml, /task design_point : steady \(system=S\)/);

  const xml = m.toXml();
  assert.ok(xml.includes(`xmlns="${ESML_V3_NS}"`));
  assert.ok(xml.includes(`schema="${ESML_V3_SCHEMA}"`));
  assert.ok(xml.includes('name="HeaterBalance"'));
  assert.ok(xml.includes('version="3.0.1"'));
  assert.ok(xml.includes('<parameter name="P_in" type="Pressure" default="1.2" unit="MPa"/>'));
  assert.ok(xml.includes('<instance name="m" model="HeaterBalanceModel"/>'));
  assert.ok(!xml.includes("modelRef="), "Canonical XML 严禁输出历史遗留属性 modelRef=");
  assert.ok(!/<parameter\b[^>]*\bvalue=/.test(xml), "Canonical XML <parameter> 必须使用 default= 而非 value=");
  assertElementOrder(
    xml,
    [
      "<models>",
      '<model name="HeaterBalanceModel">',
      "<parameters>",
      "</parameters>",
      "<variables>",
      "</variables>",
      "<equations>",
      "</equations>",
      "</models>",
      "<systems>",
      '<system name="S">',
      "<instances>",
      "</instances>",
      "</systems>",
      "<tasks>",
      '<task name="lura_steady" kind="steady" system="S">',
      "<observables>",
      "</observables>",
      "</tasks>",
    ],
    "HeaterBalance Model.toXml()",
  );
  assert.ok(xml.includes("<?esml-t-canonical"));
});

test("Model supports simulate tspan and optimize decision/bounds in ESML-T & Canonical XML", () => {
  const sim = new Model("CoolingTank")
    .param("T_amb", 20.0, { unit: "°C" })
    .param("tau", 5.0, "s")
    .var("T", 373.15, { unit: "K" })
    .equation("der(T) = (T_amb - T) / tau")
    .setTspan(0, 20, "s")
    .task({ name: "cool_60s", kind: "simulate", tspan: [0, 60], timeUnit: "s", solver: "bdf", obs: ["T [K]"] });

  assert.equal(sim.inferMode(), "simulate");
  const simEsml = sim.toEsml();
  assert.match(simEsml, /param T_amb : Temperature \[degC\] = 20\.0/);
  assert.match(simEsml, /tspan 0\.0s \.\. 20\.0s/);
  assert.match(simEsml, /tspan 0\.0s \.\. 60\.0s/);
  assert.match(simEsml, /solver fbdf/);
  assert.match(simEsml, /task cool_60s : simulate \(system=S\) \{[\s\S]*obs m\.T \[K\]/);
  const simXml = sim.toXml();
  assert.ok(simXml.includes(`schema="${ESML_V3_SCHEMA}"`));
  assert.ok(simXml.includes('<tspan start="0.0s" end="20.0s"/>'));
  assert.ok(simXml.includes('<tspan start="0.0s" end="60.0s"/>'));
  assert.ok(simXml.includes('<solver name="fbdf"/>'));
  assert.ok(simXml.includes('<observable path="m.T" unit="K"/>'));
  assertElementOrder(
    simXml,
    [
      '<task name="cool_60s" kind="simulate" system="S">',
      '<tspan start="0.0s" end="60.0s"/>',
      '<solver name="fbdf"/>',
      "<observables>",
      '<observable path="m.T" unit="K"/>',
    ],
    "CoolingTank cool_60s TaskType sequence",
  );

  // 显式 decision: true 双决策变量 + 带量纲边界：生成 _lb_val_/_ub_val_ 同量纲参数，纯决策等式降级为 con
  const opt = new Model("DispatchOpt")
    .param("load", 100, "kW")
    .param("P_ref", 1, "kW")
    .var("P1", 50, { lb: 10, ub: 80, unit: "kW", decision: true })
    .var("P2", 50, { lb: 15, ub: 70, unit: "kW", decision: true })
    .var("cost", 1000, { decision: false, observable: true })
    .equation("P1 + P2 = load")
    .equation("cost = 12 * (P1 / P_ref) + 10 * (P2 / P_ref)")
    .minimize("cost")
    .task({ name: "opt_ipopt", kind: "optimize", solver: "ipopt", select: ["obj1"], obs: ["P1", "P2", "cost"] });

  assert.equal(opt.inferMode(), "optimize");
  const optEsml = opt.toEsml();
  assert.match(optEsml, /param _lb_val_P1 : Power \[kW\] = 10\.0/);
  assert.match(optEsml, /param _ub_val_P1 : Power \[kW\] = 80\.0/);
  assert.match(optEsml, /decision var P1 : Power \[kW\] init 50\.0/);
  assert.match(optEsml, /var cost : Real init 1000\.0/);
  assert.match(optEsml, /con _lb_P1 : P1 >= _lb_val_P1/);
  assert.match(optEsml, /con _ub_P1 : P1 <= _ub_val_P1/);
  assert.match(optEsml, /con e1 : P1 \+ P2 = load/);
  assert.match(optEsml, /eq e2 : cost = 12 \* \(P1 \/ P_ref\) \+ 10 \* \(P2 \/ P_ref\)/);
  assert.match(optEsml, /obj min obj1 : obj_expr_1/);
  const optXml = opt.toXml();
  assert.ok(optXml.includes('name="_lb_val_P1" type="Power" default="10.0" unit="kW"'));
  assert.ok(optXml.includes('name="P1" type="Power" decision="true" unit="kW" initial="50.0"'));
  assert.ok(optXml.includes('<constraint name="_lb_P1">P1 &gt;= _lb_val_P1</constraint>'));
  assert.ok(optXml.includes('<constraint name="e1">P1 + P2 = load</constraint>'));
  assert.ok(optXml.includes('<objective name="obj1" sense="min">obj_expr_1</objective>'));
  assert.ok(optXml.includes('<selectObjective path="m.obj1"/>'));
  assert.ok(!optXml.includes("<select "), "Canonical XML 任务选目标必须使用 <selectObjective> 而非 <select>");
  assertElementOrder(
    optXml,
    [
      "<parameters>",
      "</parameters>",
      "<variables>",
      '<variable name="obj_expr_1" type="Real" initial="0.0"/>',
      "</variables>",
      "<equations>",
      '<equation name="eq_obj_expr_1">',
      "</equations>",
      "<constraints>",
      '<constraint name="_lb_P1">',
      "</constraints>",
      "<objectives>",
      '<objective name="obj1" sense="min">obj_expr_1</objective>',
      "</objectives>",
      '<task name="opt_ipopt" kind="optimize" system="S">',
      '<selectObjective path="m.obj1"/>',
      '<solver name="ipopt"/>',
      "<observables>",
    ],
    "DispatchOpt Canonical ModelType & TaskType sequence",
  );

  // 隐式决策优化：自动执行缩减空间二部图匹配（1 个 decision var + 1 个消元状态 var）
  const reducedOpt = new Model("TwoUnitDispatch")
    .param("load", 100.0)
    .var("P1", 50.0, { lb: 10.0, ub: 80.0 })
    .var("P2", 50.0, { lb: 10.0, ub: 80.0 })
    .equation("P1 + P2 = load")
    .minimize("0.01 * P1^2 + 0.2 * P1 + 0.02 * P2^2 + 0.1 * P2");
  const redEsml = reducedOpt.toEsml();
  assert.match(redEsml, /decision var P1 : Real init 50\.0/);
  assert.match(redEsml, /^\s+var P2 : Real init 50\.0/m);
  assert.match(redEsml, /eq e1 : P1 \+ P2 = load/);
  const redXml = reducedOpt.toXml();
  assertElementOrder(
    redXml,
    ["<models>", "<parameters>", "<variables>", "<equations>", "<constraints>", "<objectives>", "<systems>", "<tasks>"],
    "TwoUnitDispatch Canonical sequence",
  );

  // 非标识符模型名自动规范化，满足 IdentScalar
  const dirty = new Model("01 Heat-Pump Unit").var("x", 1.0).equation("x = 1.0");
  assert.ok(dirty.toXml().includes('name="m_01_Heat_Pump_Unit"'));
});

test("normalizeSolverName enforces Canonical XSD SolverNameEnum & alias mapping", () => {
  assert.equal(ESML_V3_SCHEMA, "esml/v3");
  assert.ok(CANONICAL_SOLVERS.includes("fbdf"));
  assert.ok(CANONICAL_SOLVERS.includes("rodas5p"));
  const s1: EsmlSolverName = normalizeSolverName("bdf");
  assert.equal(s1, "fbdf");
  assert.equal(normalizeSolverName("RODAS5P"), "rodas5p");
  assert.equal(normalizeSolverName("pure_nlp"), "pureNlp");
  assert.equal(normalizeSolverName("ipopt"), "ipopt");
  assert.throws(() => normalizeSolverName("unsupported_solver_xyz"), /非法 ESML 求解器名称/);
});

test("Unit normalization, extended Dim8 types, propsExpr, version constants & strict ESML_SERVER_URL guard", () => {
  assert.equal(LURA_VERSION, "0.1.0");
  assert.equal(ESML_SPEC_VERSION, "3.0.1");
  assert.deepEqual([...ALLOWED_FLUIDS], ["water", "air", "co2", "r134a", "nh3", "ch4"]);

  assert.equal(normalizeUnit("°C"), "degC");
  assert.equal(normalizeUnit("℃"), "degC");
  assert.equal(normalizeUnit("m3"), "m^3");
  assert.equal(normalizeUnit("kg/m3"), "kg/m^3");
  assert.equal(normalizeUnit("mW"), "mW"); // 严禁将毫瓦误折为兆瓦

  assert.equal(inferTypeFromUnit("MPa"), "Pressure");
  assert.equal(inferTypeFromUnit("Pag"), "Pressure");
  assert.equal(inferTypeFromUnit("degC"), "Temperature");
  assert.equal(inferTypeFromUnit("°C"), "Temperature");
  assert.equal(inferTypeFromUnit("deltaK"), "TemperatureDifference");
  assert.equal(inferTypeFromUnit("GJ"), "Energy");
  assert.equal(inferTypeFromUnit("Wh"), "Energy");
  assert.equal(inferTypeFromUnit("CUR/kWh"), "EnergyPrice");
  assert.equal(inferTypeFromUnit("s"), "Time");
  assert.equal(inferTypeFromUnit("unknown"), "Real");

  assert.equal(propsExpr("h", "water", { T: "T_steam", p: "p_steam" }), "props.tp_water_h(T_steam, p_steam)");
  assert.equal(propsExpr("enthalpy", "water", { T: 373.15, x: 0.5 }), "props.tx_water_enthalpy(373.15, 0.5)");
  assert.throws(() => propsExpr("h", "water", { T: "T" }), /压力 p.*干度 x/);
  assert.throws(() => propsExpr("h", "water", { T: "T", p: "p", x: 0.5 }), /压力 p.*干度 x/);

  assert.equal(stripObservableKey("m.P_out [MPa]"), "P_out");
  assert.equal(stripObservableKey("chiller.cap_ft [1]"), "chiller.cap_ft");

  assert.throws(() => resolveEsmlHost("ftp://bad.host"), /http:\/\/ 或 https:\/\//);

  // 严格 ESML_SERVER_URL 守卫：仅设历史 ESML_SERVER 时必须拒绝，不得静默兜底
  const savedUrl = process.env.ESML_SERVER_URL;
  const savedLegacy = process.env.ESML_SERVER;
  delete process.env.ESML_SERVER_URL;
  process.env.ESML_SERVER = "https://legacy.example.invalid";
  try {
    assert.throws(() => resolveEsmlHost(), /ESML_SERVER_URL/);
    process.env.ESML_SERVER_URL = "https://solve.ai4energy.cn///";
    assert.equal(resolveEsmlHost(), "https://solve.ai4energy.cn");
  } finally {
    if (savedUrl === undefined) delete process.env.ESML_SERVER_URL;
    else process.env.ESML_SERVER_URL = savedUrl;
    if (savedLegacy === undefined) delete process.env.ESML_SERVER;
    else process.env.ESML_SERVER = savedLegacy;
  }
});

test("Model constructor guards & Project.connect strict validation", () => {
  const m = new Model("GuardDemo").param("a", 1.0).var("x", 2.0, { lb: 0, ub: 5 });
  assert.throws(() => m.param("a", 2.0), /重复声明/);
  assert.throws(() => m.var("a", 1.0), /重复声明/);
  assert.throws(() => m.var("x", 3.0), /重复声明/);
  assert.throws(() => m.param("bad_nan", Number.NaN), /有限实数/);
  assert.throws(() => m.var("bad_inf", Number.POSITIVE_INFINITY), /有限实数/);
  assert.throws(() => m.var("bad_bounds", 5, { lb: 10, ub: 2 }), /下界 lb.*不能大于上界 ub/);
  assert.throws(() => m.setTspan(10, 5), /非法仿真时间区间/);

  const p = new Project("StrictProj")
    .addNode({ id: "n1", kind: "Pump", x: 0, y: 0, params: {} })
    .addNode({ id: "n2", kind: "Boiler", x: 100, y: 0, params: {} });
  assert.throws(() => p.connect("bad", "n2.in", "water", null, { strict: true }), /非法端口端点格式/);
  assert.throws(() => p.connect("n1.out", "n1.in", "water", null, { strict: true }), /自环/);
  assert.throws(() => p.connect("n1.out", "missing.in", "water", null, { strict: true }), /不存在的节点/);
  assert.throws(
    () => p.connect("n1.bad_port", "n2.in", "water", { Pump: { ports: [{ id: "out" }] }, Boiler: { ports: [{ id: "in" }] } }, { strict: true }),
    /不存在端口/,
  );
});

test("Project exports strongly-typed 3NF layout JSON decoupled from Vue/React UI", () => {
  const proj = new Project("RankineStudio")
    .addNode({ id: "pump", kind: "Pump", x: 120.4, y: 200.6, params: { dp: 9e5, eta: 0.8 } })
    .addNode({ id: "boiler", kind: "Boiler", x: 340, y: 160, params: { T_out: 600 } })
    .connect("pump.out", "boiler.inlet", "water")
    .connect("pump.out", "boiler.inlet", "water") // duplicate edge ignored
    .connect("pump.out", "pump.inlet", "water"); // self-loop ignored

  const layout: Layout3nfJson = proj.toLayoutJson();
  assert.equal(layout.schema, "esml-studio-layout/3nf/v3.0");
  assert.equal(layout.xmlns, ESML_V3_NS);
  assert.equal(layout.project, "RankineStudio");
  assert.equal(layout.nodes.length, 2);
  assert.equal(layout.nodes[0].x, 120);
  assert.equal(layout.nodes[0].y, 201);
  assert.equal(layout.edges.length, 1);
  assert.equal(layout.parameters.length, 3);

  proj.removeNode("pump");
  assert.equal(proj.nodes.length, 1);
  assert.equal(proj.edges.length, 0);
});

test("Project.toXml() & Project.toEsml() emit Canonical XSD ESML v3.0.1 XML across chain, loop, overrides, fan-in & empty", () => {
  const rankine = new Project("RankineFlowsheet", {
    title: "朗肯动力主链",
    templateId: "rankine-demo",
    industry: "热能动力",
  })
    .addNode({ id: "src", kind: "Source", x: 80, y: 180, params: { fluid: "water", m_dot: 2.0 } })
    .addNode({ id: "pump", kind: "Pump", x: 240, y: 180, params: { dp: 4.0, eta: 0.82 }, paramSpecs: { dp: { unit: "MPa" } } })
    .addNode({ id: "boiler", kind: "Boiler", x: 420, y: 180, params: { T_out: 750.0 }, paramSpecs: { T_out: { unit: "K" } } })
    .connect("src.out", "pump.inlet", "water")
    .connect("pump.out", "boiler.inlet", "steam");

  const rXml = rankine.toXml();
  assert.ok(rXml.includes(`xmlns="${ESML_V3_NS}"`));
  assert.ok(rXml.includes(`schema="${ESML_V3_SCHEMA}"`));
  assert.ok(rXml.includes('name="RankineFlowsheet" version="3.0.1"'));
  assert.ok(rXml.includes('<extension ns="esml.ext.canvas" tier="official" required="false"/>'));
  assert.ok(rXml.includes('<parameter name="dp" type="Pressure" default="4.0" unit="MPa"/>'));
  assert.ok(!rXml.includes('name="fluid"'), "非数值字符串参数不得写入数值 <parameter>");
  assert.ok(rXml.includes('<connection name="edge_1" from="src.out" to="pump.inlet"/>'));
  assert.ok(rXml.includes('<edge connection="edge_2" medium="steam"/>'));
  assert.ok(rXml.includes("<?esml-t-canonical"));
  assertElementOrder(
    rXml,
    [
      "<metadata>",
      "<extensions>",
      "<models>",
      "<systems>",
      "<instances>",
      "<connections>",
      "<canvas ",
      "</systems>",
      "<tasks>",
      "<observables>",
      "</tasks>",
    ],
    "RankineFlowsheet Project.toXml()",
  );

  // 共享模型多实例覆盖：p1/p2 同类同结构 -> 复用 model Pump，在 task 中输出 <overrides>
  const twin = new Project("TwinPumps")
    .addNode({ id: "p1", kind: "Pump", x: 100, y: 100, params: { dp: 2.5 }, paramSpecs: { dp: { unit: "MPa" } } })
    .addNode({ id: "p2", kind: "Pump", x: 300, y: 100, params: { dp: 3.5 }, paramSpecs: { dp: { unit: "MPa" } } });
  const twinXml = twin.toXml();
  assert.equal((twinXml.match(/<model name="Pump">/g) ?? []).length, 1);
  assert.ok(twinXml.includes('<override path="p2.dp" value="3.5" unit="MPa"/>'));
  assertElementOrder(twinXml, ["<overrides>", "</overrides>", "<observables>", "</observables>"], "TwinPumps TaskType order");

  // 扇入拓扑（a.out -> m.inlet, b.out -> m.inlet）与 CanvasMediumEnum 工质映射
  const fanIn = new Project("FanInPlant")
    .addNode({ id: "a", kind: "SrcA", x: 80, y: 80, params: {} })
    .addNode({ id: "b", kind: "SrcB", x: 80, y: 200, params: {} })
    .addNode({ id: "m", kind: "Mixer", x: 280, y: 140, params: {} })
    .connect("a.out", "m.inlet", "process")
    .connect("b.out", "m.inlet", "electric");
  const fanXml = fanIn.toXml();
  assert.ok(fanXml.includes('<edge connection="edge_1" medium="signal"/>'), '未列入 CanvasMediumEnum 的工质（如 "process"）应规范回退为 "signal"');
  assert.ok(fanXml.includes('<edge connection="edge_2" medium="power"/>'), '"electric" 应规范映射为 CanvasMediumEnum "power"');

  // 空项目导出仍严格合法
  const emptyXml = new Project("EmptyProj").toXml();
  assert.ok(emptyXml.includes(`schema="${ESML_V3_SCHEMA}"`));
  assert.ok(emptyXml.includes('<instance name="root" model="EmptyProjPlaceholder"/>'));
});

test("toEsmlx placeholder throws LuraLibraryError [LURA-LIB-003] with commercial/flagship exclusivity", () => {
  const m = new Model("SecretPlant").var("x", 1.0);
  assert.throws(
    () => m.toEsmlx(),
    (err: unknown) =>
      err instanceof LuraLibraryError &&
      err.code === "LURA-LIB-003" &&
      /商业版及旗舰求解内核/.test(err.message),
  );
});

test("runRemoteEsml & runJob unify auth headers, completed status, values/trajectory, encrypted polling & [LURA-LIB-005]", async () => {
  let slowMode = false;
  let forceAuthFail = false;
  const encPolls: string[] = [];
  let lastAuthHeaders: Record<string, string | string[] | undefined> = {};

  const server = http.createServer((req, res) => {
    const reqUrl = req.url || "/";
    lastAuthHeaders = { authorization: req.headers.authorization, "x-ai4e-key": req.headers["x-ai4e-key"] };
    if (forceAuthFail) {
      res.writeHead(401, { "Content-Type": "text/plain" });
      res.end("Unauthorized");
      return;
    }
    if (req.method === "POST" && reqUrl === "/v1/jobs") {
      let body = "";
      req.on("data", (c) => {
        body += String(c);
      });
      req.on("end", () => {
        if (slowMode) {
          const timer = setTimeout(() => {
            if (!res.writableEnded) {
              res.writeHead(202, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ job_id: "slow-1", status: "running" }));
            }
          }, 400);
          req.on("close", () => clearTimeout(timer));
          return;
        }
        const parsed = JSON.parse(body) as { source_esmlx_b64?: string };
        if (parsed.source_esmlx_b64) {
          encPolls.push("POST /v1/jobs");
          res.writeHead(202, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ job_id: "enc-99", status: "queued" }));
          return;
        }
        res.writeHead(202, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ job_id: "ok-1", status: "running" }));
      });
      return;
    }
    if (req.method === "GET" && reqUrl === "/v1/jobs/ok-1") {
      // 验证终态 "completed" 正常收敛，不陷入死等超时
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ job_id: "ok-1", status: "completed" }));
      return;
    }
    if (req.method === "GET" && reqUrl === "/v1/jobs/ok-1/result") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          result: {
            observables: { "m.P_out [MPa]": 1.05, "m.x": 42.5 },
            objective: 1.25,
            details: {
              trajectory: {
                t: [0, 1, 2],
                series: { "m.T [K]": [373.15, 350.0, 330.0] },
              },
            },
          },
        }),
      );
      return;
    }
    if (req.method === "GET" && reqUrl === "/v1/jobs/enc-99") {
      encPolls.push("GET /v1/jobs/enc-99");
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ job_id: "enc-99", status: "finished" }));
      return;
    }
    if (req.method === "GET" && reqUrl === "/v1/jobs/enc-99/result") {
      encPolls.push("GET /v1/jobs/enc-99/result");
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          result: { observables: { "m.eta": 0.91 }, objective: null, details: {} },
        }),
      );
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const host = `http://127.0.0.1:${port}`;

  try {
    const sol = await runRemoteEsml('esml Demo version "3.0.1"\n', { host, apiKey: "k1", timeoutMs: 3000 });
    assert.equal(sol.ok, true);
    assert.equal(sol.backend, "remote");
    assert.equal(sol.jobId, "ok-1");
    assert.equal(sol.observables["m.x"], 42.5);
    assert.equal(sol.values.P_out, 1.05);
    assert.equal(sol.values.x, 42.5);
    assert.deepEqual(sol.time, [0, 1, 2]);
    assert.deepEqual(sol.series?.T, [373.15, 350.0, 330.0]);
    assert.equal(sol.objective, 1.25);
    assert.equal(lastAuthHeaders.authorization, "Bearer k1");
    assert.equal(lastAuthHeaders["x-ai4e-key"], "k1");

    // 加密 .esmlx 组件通过真实 HTTP 必须完整执行 POST(202 queued) -> GET status -> GET result
    const dummyComp = {
      component_id: "pro/demo:SecretComp",
      domain: "pro",
      discipline: "energy",
      tier: "pro",
      model_name: "SecretComp",
      esml_path: "pro/secret.esmlx",
      esml: "",
      xml: "",
      visual: null,
      params: [],
      param_defaults: {},
      tasks: [{ name: "run_default", kind: "steady" }],
      fluids: [],
      isEncrypted: true,
      esmlxBase64: "RVNNTFg=",
      toEsml: () => "",
      toXml: () => "",
      toEsmlx: () => {
        throw new LuraLibraryError("LURA-LIB-003", "restricted");
      },
      run: (opts = {}) => runJob(dummyComp, { ...opts, mode: "run" }),
      check: (opts = {}) => runJob(dummyComp, { ...opts, mode: "check" }),
    };
    const encSol = await runJob(dummyComp, { host, apiKey: "k-enc", timeoutMs: 3000 });
    assert.equal(encSol.ok, true);
    assert.equal(encSol.backend, "remote");
    assert.equal(encSol.jobId, "enc-99");
    assert.equal(encSol.values.eta, 0.91);
    assert.deepEqual(encPolls, ["POST /v1/jobs", "GET /v1/jobs/enc-99", "GET /v1/jobs/enc-99/result"]);

    // 真实网络路径 HTTP 401 -> runJob 必须统一抛 LuraLibraryError [LURA-LIB-005]
    forceAuthFail = true;
    await assert.rejects(
      () => runJob({ ...dummyComp, isEncrypted: false, esml: 'esml X version "3.0.1"\n' }, { host, apiKey: "bad" }),
      (err: unknown) => err instanceof LuraLibraryError && err.code === "LURA-LIB-005",
    );
    forceAuthFail = false;

    // 外部 AbortSignal 主动取消 -> AbortError
    const ac = new AbortController();
    ac.abort();
    await assert.rejects(
      () => runRemoteEsml('esml Demo version "3.0.1"\n', { host, signal: ac.signal }),
      (err: unknown) => err instanceof DOMException && err.name === "AbortError",
    );

    // 内部 timeoutMs 超时 -> runRemoteEsml 抛 ESML_TIMEOUT；runJob 包装为 [LURA-LIB-005]
    slowMode = true;
    await assert.rejects(
      () => runRemoteEsml('esml Demo version "3.0.1"\n', { host, timeoutMs: 60 }),
      (err: unknown) =>
        err instanceof Error &&
        err.name === "TimeoutError" &&
        (err as { code?: string }).code === "ESML_TIMEOUT",
    );
    await assert.rejects(
      () => runJob({ ...dummyComp, isEncrypted: false, esml: 'esml X version "3.0.1"\n' }, { host, timeoutMs: 60 }),
      (err: unknown) =>
        err instanceof LuraLibraryError &&
        err.code === "LURA-LIB-005" &&
        err.details?.remoteCode === "ESML_TIMEOUT",
    );
  } finally {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  // 网络不可达 / fetch failed 友好中文排查指引（模拟 fetch failed 与真实关闭端口双验证）
  const mNet = new Model("OfflineNetTest")
    .param("P_in", 1.2, "MPa")
    .var("P_out", 1.0, { unit: "MPa" })
    .equation("P_out = P_in");

  const savedApiKey = process.env.ESML_API_KEY;
  delete process.env.ESML_API_KEY;
  try {
    const failingFetch = (async () => {
      const inner = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:9"), { code: "ECONNREFUSED" });
      throw new TypeError("fetch failed", { cause: inner });
    }) as typeof fetch;

    await assert.rejects(
      () => mNet.solve({ host: "https://solve.ai4energy.cn", fetchFn: failingFetch }),
      (err: unknown) =>
        err instanceof Error &&
        (err as { code?: string }).code === "ESML_NETWORK_ERROR" &&
        /无法连接远端 ESML 求解服务/.test(err.message) &&
        /ESML_SERVER_URL/.test(err.message) &&
        /ESML_API_KEY/.test(err.message) &&
        /examples\/01_node_model_xml_and_remote\.ts/.test(err.message) &&
        /ECONNREFUSED/.test(err.message),
    );

    // 真实已关闭端口的 Node fetch failed 回归
    await assert.rejects(
      () => mNet.solve({ host, timeoutMs: 2000 }),
      (err: unknown) =>
        err instanceof Error &&
        (err as { code?: string }).code === "ESML_NETWORK_ERROR" &&
        /ESML_SERVER_URL/.test(err.message) &&
        /ESML_API_KEY/.test(err.message) &&
        /examples\/01_node_model_xml_and_remote\.ts/.test(err.message),
    );
  } finally {
    if (savedApiKey !== undefined) process.env.ESML_API_KEY = savedApiKey;
  }
});

test("verifySha256 & LuraLibrary integrity guards throw [LURA-LIB-004] on checksum mismatch or corrupted catalog", async () => {
  const sample = 'esml ChecksumDemo version "3.0.1"\n';
  const expected = await verifySha256(
    sample,
    "0000000000000000000000000000000000000000000000000000000000000000",
    "probe",
  ).catch((err) => {
    assert.ok(err instanceof LuraLibraryError && err.code === "LURA-LIB-004");
    return String(err.details?.actual ?? "");
  });
  assert.match(expected, /^[0-9a-f]{64}$/);
  assert.equal(await verifySha256(sample, expected, "probe"), expected);

  const tamperedFiles = new Map<string, string>([
    [
      "catalog.json",
      JSON.stringify({
        schema: "esml.library-catalog/v1",
        esml_version: "3.0.1",
        components: [
          {
            component_id: "00-core/demo:Tampered",
            domain: "00-core",
            discipline: "core",
            tier: "community",
            model_name: "Tampered",
            esml_path: "00-core/tampered.esml",
            tasks: [],
            sha256_esml: expected,
          },
        ],
      }),
    ],
    ["00-core/tampered.esml", 'esml Tampered version "3.0.1"\n'],
  ]);
  const tamperFetch = (async (input: string | URL | Request) => {
    const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const hit = tamperedFiles.get(u.replace(/^\/library\//, ""));
    return hit === undefined ? new Response("Not Found", { status: 404 }) : new Response(hit, { status: 200 });
  }) as typeof fetch;

  const tamperedLib = new LuraLibrary("/library", { fetchFn: tamperFetch });
  await assert.rejects(
    () => tamperedLib.load("00-core/demo:Tampered"),
    (err: unknown) => err instanceof LuraLibraryError && err.code === "LURA-LIB-004",
  );

  // 损坏的 catalog.json -> [LURA-LIB-004]
  const badCatLib = new LuraLibrary("/library", {
    fetchFn: (async () => new Response(JSON.stringify({ schema: "broken" }), { status: 200 })) as typeof fetch,
  });
  await assert.rejects(
    () => badCatLib.loadCatalog(),
    (err: unknown) => err instanceof LuraLibraryError && err.code === "LURA-LIB-004",
  );
});

test("Offline LuraLibrary + StudioCatalogEntry + Project 3NF port validation & runJob error guards", async () => {
  const cidA = "06-buildings-hvac/hvac/electric-eir:ElectricEirChiller";
  const cidB = "06-buildings-hvac/hvac/stratified-thermal-storage-tank:StratifiedHotWaterTank";

  const catalog: LibraryCatalogData = {
    schema: "esml.library-catalog/v1",
    esml_version: "3.0.1",
    components: [
      {
        component_id: cidA,
        domain: "06-buildings-hvac",
        discipline: "hvac",
        tier: "community",
        model_name: "ElectricEirChiller",
        esml_path: "06-buildings-hvac/hvac/electric-eir.esml",
        xml_path: "06-buildings-hvac/hvac/electric-eir.esml.xml",
        tasks: [{ name: "verify_steady", kind: "steady" }],
        param_defaults: { q_evap_nom: 700000, cop_nom: 5.8 },
      },
      {
        component_id: cidB,
        domain: "06-buildings-hvac",
        discipline: "hvac",
        tier: "community",
        model_name: "StratifiedHotWaterTank",
        esml_path: "06-buildings-hvac/hvac/tank.esml",
        tasks: [{ name: "verify_sim", kind: "simulate" }],
        param_defaults: { mFlowNet: 0.8 },
      },
    ],
  };

  const vocab: VisualVocabV2 = {
    schema: "ai4e-visual-vocab/v2",
    esml_version: "3.0.1",
    media: { water: { label: "水", color: "#2E6FB8", studio_medium: "water" } },
    disciplines: { hvac: { label: "暖通", short: "暖通", studio_category: "heatpump" } },
    icon_keys: { CoolingCoil: { label: "表冷" }, HeatRecoveryUnit: { label: "水箱" } },
  };

  const vis: Visual3nfFileV2 = {
    schema: "ai4e-visual-3nf/v2",
    domain: "06-buildings-hvac",
    esml_version: "3.0.1",
    grid_px: 24,
    port_snap_px: 12,
    bindings: [
      {
        component_id: cidA,
        display_name: "水冷离心式冷水机组",
        short_desc: "离心冷水机组",
        tag_prefix: "CH",
        icon_key: "CoolingCoil",
        default_size: { width: 96, height: 72 },
        composable: false,
        ports: [
          { id: "chw_in", label: "冷冻水进温", kind: "signal_in", esml_ref: "T_chw_in", medium: "water", side: "left", offset: 0.33, dir: "in" },
          { id: "chw_out", label: "冷冻水出温", kind: "signal_out", esml_ref: "T_chw_out", medium: "water", side: "right", offset: 0.33, dir: "out" },
        ],
        badges: [{ slot: "primary", esml_ref: "q_evap", label: "制冷负荷", unit: "W", format: ".3f" }],
        params: [
          { esml_ref: "q_evap_nom", label: "额定制冷量", short_label: "额定冷量", unit: "W", display_unit: "kW", min: 1e5, max: 1e7, step: 5e4, hint: "铭牌冷量" },
        ],
      },
      {
        component_id: cidB,
        display_name: "分层蓄热水箱",
        short_desc: "蓄热水箱",
        tag_prefix: "ST",
        icon_key: "HeatRecoveryUnit",
        default_size: { width: 96, height: 96 },
        composable: false,
        ports: [
          { id: "bot_cold", label: "底部回水进温", kind: "signal_in", esml_ref: "tColdIn", medium: "water", side: "left", offset: 0.75, dir: "in" },
        ],
        badges: [{ slot: "primary", esml_ref: "t1", label: "顶层水温", unit: "K", format: ".2f" }],
        params: [
          { esml_ref: "mFlowNet", label: "充放流量", short_label: "流量", unit: "kg/s", min: -2, max: 2, step: 0.1, hint: "流量" },
        ],
      },
    ],
  };

  const files = new Map<string, string>([
    ["catalog.json", JSON.stringify(catalog)],
    ["schemas/visual-vocab.v2.json", JSON.stringify(vocab)],
    ["06-buildings-hvac/visual-3nf.json", JSON.stringify(vis)],
    ["06-buildings-hvac/hvac/electric-eir.esml", 'esml Chiller version "3.0.1"\nmodel ElectricEirChiller {}\n'],
    ["06-buildings-hvac/hvac/electric-eir.esml.xml", `<esml xmlns="${ESML_V3_NS}" schema="${ESML_V3_SCHEMA}" name="ElectricEirChiller" version="3.0.1"/>`],
    ["06-buildings-hvac/hvac/tank.esml", 'esml Tank version "3.0.1"\nmodel StratifiedHotWaterTank {}\n'],
  ]);

  const memFetch = (async (input: string | URL | Request) => {
    const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const rel = u.replace(/^\/library\//, "");
    const hit = files.get(rel);
    return hit === undefined ? new Response("Not Found", { status: 404 }) : new Response(hit, { status: 200 });
  }) as typeof fetch;

  const lib = new LuraLibrary("/library", { fetchFn: memFetch });
  const hits = await lib.search("冷水机组", { discipline: "hvac" });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].component_id, cidA);

  const [compA, compB] = await Promise.all([lib.load(cidA), lib.load(cidB)]);
  const entryA = toStudioCatalogEntry(compA);
  const entryB = toStudioCatalogEntry(compB);
  // 关键类型回归：Record<string, StudioCatalogEntry> 必须可直接传入 Project（兼容 CatalogEntryLike）
  const catalogByKind: Record<string, StudioCatalogEntry> = {
    [entryA.kind]: entryA,
    [entryB.kind]: entryB,
  };

  const layout: Layout3nfJson = new Project("OfflineHvac")
    .addNode({ id: "ch1", kind: entryA.kind, tag: "CH-01", x: 100, y: 120, params: { q_evap_nom: 700000 } })
    .addNode({ id: "tk1", kind: entryB.kind, tag: "ST-01", x: 340, y: 120, params: { mFlowNet: 0.8 } })
    .connect("ch1.chw_out", "tk1.bot_cold", "water", catalogByKind)
    .connect("ch1.nonexistent", "tk1.bot_cold", "water", catalogByKind) // 非法端口应被过滤
    .toLayoutJson(catalogByKind);

  assert.equal(layout.edges.length, 1);
  assert.equal(layout.visualElements?.[cidA]?.icon_key, "CoolingCoil");
  assert.equal(layout.visualElements?.[cidA]?.badges?.length, 1);
  assert.equal(layout.parameterUnits?.[cidA]?.q_evap_nom?.displayUnit, "kW");

  // comp.check() / comp.run() 便捷方法 + runJob mode="check"、加密组件 check 拒绝 [LURA-LIB-003]、result HTTP 500 -> [LURA-LIB-005]
  const checkFetch = (async () => new Response(JSON.stringify({ ok: true, diagnostics: [] }), { status: 200 })) as typeof fetch;
  const chk = await compA.check({ server: "https://solve.ai4energy.cn", fetchFn: checkFetch });
  assert.equal(chk.ok, true);
  assert.equal(chk.backend, "remote");

  await assert.rejects(
    () => runJob({ ...compA, isEncrypted: true }, { mode: "check", server: "https://solve.ai4energy.cn", fetchFn: checkFetch }),
    (err: unknown) => err instanceof LuraLibraryError && err.code === "LURA-LIB-003",
  );

  const failResultFetch = (async (input: string | URL | Request) => {
    const u = String(input);
    if (u.endsWith("/v1/jobs")) {
      return new Response(JSON.stringify({ job_id: "j-fail" }), { status: 202 });
    }
    return new Response("Internal Error", { status: 500 });
  }) as typeof fetch;

  await assert.rejects(
    () => runJob(compA, { server: "https://solve.ai4energy.cn", fetchFn: failResultFetch }),
    (err: unknown) => err instanceof LuraLibraryError && err.code === "LURA-LIB-005",
  );
  // Node.js 环境若误传相对路径 "/library" 且未注入自定义 fetchFn，应给出清晰中文 [LURA-LIB-001] 指引
  const relLibInNode = new LuraLibrary("/library");
  await assert.rejects(
    () => relLibInNode.loadCatalog(),
    (err: unknown) =>
      err instanceof LuraLibraryError &&
      err.code === "LURA-LIB-001" &&
      /浏览器同源/.test(err.message) &&
      /ESML_LIBRARY_PATH/.test(err.message) &&
      /examples\/02_node_library_and_3nf\.ts/.test(err.message),
  );
});

test("Built dist/lura.js and dist/lura.d.ts match src exports with zero relative or .ts imports", async () => {
  const repoRoot = path.resolve(import.meta.dirname, "..");
  const distPath = path.join(repoRoot, "dist", "lura.js");
  const dtsPath = path.join(repoRoot, "dist", "lura.d.ts");
  const pkgPath = path.join(repoRoot, "package.json");

  assert.ok(fs.existsSync(distPath), "构建产物 dist/lura.js 必须存在");
  assert.ok(fs.existsSync(dtsPath), "类型声明产物 dist/lura.d.ts 必须存在");

  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as {
    types?: string;
    exports?: { "."?: { types?: string; import?: string } };
    files?: string[];
  };
  assert.equal(pkg.types, "./dist/lura.d.ts");
  assert.equal(pkg.exports?.["."]?.types, "./dist/lura.d.ts");
  assert.equal(pkg.exports?.["."]?.import, "./dist/lura.js");
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes("dist/lura.d.ts"));

  const code = fs.readFileSync(distPath, "utf8");
  assert.ok(
    !/(?:import|export)\s+[^;\n]*from\s+["']\./.test(code),
    "dist/lura.js 不得包含未剥离的相对模块导入/导出",
  );

  const dts = fs.readFileSync(dtsPath, "utf8");
  assert.ok(
    !/(?:import|export)\s+[^;\n]*from\s+["']\./.test(dts),
    "dist/lura.d.ts 不得包含相对路径导入/导出",
  );
  assert.ok(
    !/from\s+["'][^"']+\.ts["']/.test(dts),
    "dist/lura.d.ts 不得包含 .ts 后缀导入（避免消费方触发 TS5097）",
  );

  const distMod = await import("../dist/lura.js");
  const expectedExports = [
    "ALLOWED_FLUIDS",
    "CANONICAL_SOLVERS",
    "ESML_SPEC_VERSION",
    "ESML_V3_NS",
    "ESML_V3_SCHEMA",
    "LURA_VERSION",
    "LuraLibrary",
    "LuraLibraryError",
    "Model",
    "Project",
    "executeRemoteJobPayload",
    "inferTypeFromUnit",
    "mapDisciplineToStudioCategory",
    "mapMediumToStudio",
    "normalizeSolveResult",
    "normalizeSolverName",
    "normalizeUnit",
    "propsExpr",
    "resolveEsmlHost",
    "runJob",
    "runRemoteEsml",
    "stripObservableKey",
    "toStudioCatalogEntry",
    "verifySha256",
  ];
  for (const name of expectedExports) {
    assert.ok(name in distMod, `dist/lura.js 缺少导出符号：${name}`);
    assert.match(
      dts,
      new RegExp(`export\\s+declare\\s+(?:const|function|class)\\s+${name}\\b`),
      `dist/lura.d.ts 缺少运行时符号声明：${name}`,
    );
  }

  for (const typeName of [
    "AllowedFluid",
    "EsmlNetworkError",
    "EsmlSolverName",
    "EsmlTimeoutError",
    "Layout3nfJson",
    "LibraryComponent",
    "LuraLibErrorCode",
    "RemoteSolveOptions",
    "SolveResult",
    "StudioCatalogEntry",
    "Visual3nfFileV2",
    "VisualVocabV2",
  ]) {
    assert.match(
      dts,
      new RegExp(`export\\s+(?:interface|type)\\s+${typeName}\\b`),
      `dist/lura.d.ts 缺少核心类型声明：${typeName}`,
    );
  }

  const mSrc = new Model("ParityCheck").param("P_in", 1.2, "MPa").var("P_out", 1.0, { unit: "MPa" }).equation("P_out = P_in");
  const mDist = new distMod.Model("ParityCheck").param("P_in", 1.2, "MPa").var("P_out", 1.0, { unit: "MPa" }).equation("P_out = P_in");
  assert.equal(mDist.toEsml(), mSrc.toEsml());
  assert.equal(mDist.toXml(), mSrc.toXml());

  const pSrc = new Project("ProjParity")
    .addNode({ id: "a", kind: "Pump", x: 100, y: 120, params: { dp: 1.5 } })
    .addNode({ id: "b", kind: "Boiler", x: 300, y: 120, params: { T: 600 } })
    .connect("a.out", "b.inlet", "water");
  const pDist = new distMod.Project("ProjParity")
    .addNode({ id: "a", kind: "Pump", x: 100, y: 120, params: { dp: 1.5 } })
    .addNode({ id: "b", kind: "Boiler", x: 300, y: 120, params: { T: 600 } })
    .connect("a.out", "b.inlet", "water");
  assert.equal(pDist.toEsml(), pSrc.toEsml());
  assert.equal(pDist.toXml(), pSrc.toXml());
});

function createFileFetch(rootDir: string): typeof fetch {
  return (async (input: string | URL | Request) => {
    const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const rel = rawUrl.replace(/^\/library\/?/, "").replace(/^https?:\/\/[^/]+\/library\/?/, "");
    const abs = path.join(rootDir, rel);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      return new Response("Not Found", { status: 404 });
    }
    const content = fs.readFileSync(abs, "utf8");
    return new Response(content, {
      status: 200,
      headers: { "Content-Type": abs.endsWith(".json") ? "application/json" : "text/plain; charset=utf-8" },
    });
  }) as typeof fetch;
}

test("LuraLibrary searches, loads, converts to Studio entry, and routes remote jobs", async (t) => {
  const envRoot = (process.env.ESML_LIBRARY_PATH || "").split(path.delimiter)[0]?.trim();
  if (!envRoot || !fs.existsSync(path.join(envRoot, "catalog.json"))) {
    t.skip("未设置 ESML_LIBRARY_PATH（指向社区标准库目录），跳过标准库联调测试");
    return;
  }
  const libRoot = envRoot;

  const lib = new LuraLibrary("/library", { fetchFn: createFileFetch(libRoot) });
  const hits = await lib.search("冷水机组", { discipline: "hvac", tier: "community" });
  assert.ok(hits.length >= 1, "中文检索冷水机组不应为空");
  assert.ok(hits.some((h) => h.component_id === "06-buildings-hvac/hvac/electric-eir:ElectricEirChiller"));

  const comp = await lib.load("06-buildings-hvac/hvac/electric-eir:ElectricEirChiller");
  assert.ok(comp.esml.includes("model ElectricEirChiller"));
  assert.ok(comp.xml.includes(ESML_V3_NS));
  assert.equal(comp.visual?.icon_key, "CoolingCoil");
  assert.ok(comp.params.length >= 3);
  assert.ok(comp.tasks.some((tk) => tk.name === "verify_steady"));
  assert.throws(() => comp.toEsmlx(), /\[LURA-LIB-003\]/);

  const entry = toStudioCatalogEntry(comp);
  assert.equal(entry.kind, comp.component_id);
  assert.equal(entry.category, "heatpump");
  assert.equal(entry.icon_key, "CoolingCoil");
  assert.equal(entry.source, "library");
  assert.equal(entry.composable, false);
  assert.deepEqual(entry.badge_layout, ["header", "metrics"]);
  assert.ok(Array.isArray(entry.badges) && entry.badges.length >= 1);
  assert.ok(Object.keys(entry.defaultParams).length >= 3);
  for (const p of entry.ports) {
    assert.ok(p.name && p.name === p.label, "ports[].name 必须为中文 label");
  }

  // 路由校验：local 拒绝 [LURA-LIB-002]，无 server 拒绝 [LURA-LIB-005]，模拟远端成功
  await assert.rejects(() => runJob(comp, { backend: "local" }), (err: unknown) => {
    assert.ok(err instanceof LuraLibraryError && err.code === "LURA-LIB-002");
    return true;
  });

  const savedSrv = process.env.ESML_SERVER_URL;
  const savedSrv2 = process.env.ESML_SERVER;
  delete process.env.ESML_SERVER_URL;
  delete process.env.ESML_SERVER;
  try {
    await assert.rejects(() => runJob(comp, { task: "verify_steady" }), (err: unknown) => {
      assert.ok(err instanceof LuraLibraryError && err.code === "LURA-LIB-005");
      return true;
    });
  } finally {
    if (savedSrv !== undefined) process.env.ESML_SERVER_URL = savedSrv;
    if (savedSrv2 !== undefined) process.env.ESML_SERVER = savedSrv2;
  }

  const calls: Array<{ url: string; headers: Record<string, string>; body?: string }> = [];
  const mockFetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    calls.push({
      url: u,
      headers: (init?.headers || {}) as Record<string, string>,
      body: typeof init?.body === "string" ? init.body : undefined,
    });
    if (u.endsWith("/v1/jobs")) {
      return new Response(JSON.stringify({ job_id: "ts-job-1", status: "succeeded" }), { status: 202 });
    }
    if (u.endsWith("/v1/jobs/ts-job-1/result")) {
      return new Response(JSON.stringify({ ok: true, observables: { "chiller.cap_ft": 1.000136622666169 } }), {
        status: 200,
      });
    }
    return new Response("{}", { status: 404 });
  }) as typeof fetch;

  const sol = await runJob(comp, {
    task: "verify_steady",
    server: "https://solve.ai4energy.cn",
    apiKey: "tok-ts",
    fetchFn: mockFetch,
  });
  assert.equal(sol.ok, true);
  assert.ok(Math.abs(sol.observables["chiller.cap_ft"] - 1.000136622666169) < 1e-9);
  assert.equal(calls[0].headers.Authorization, "Bearer tok-ts");

  // 加密组件在 local 报 [LURA-LIB-003]
  const encComp = { ...comp, isEncrypted: true, esmlxBase64: "RVNNTFg=" };
  await assert.rejects(() => runJob(encComp, { backend: "local" }), (err: unknown) => {
    assert.ok(err instanceof LuraLibraryError && err.code === "LURA-LIB-003");
    return true;
  });
});
