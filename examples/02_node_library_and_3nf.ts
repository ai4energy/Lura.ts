/**
 * Node.js 24 原生直跑示例 02：
 * 标准组件库加载（`LuraLibrary`）、Studio 目录适配（`toStudioCatalogEntry`）、
 * 3NF 画布拓扑组装与端口校验（`Project.toLayoutJson`），以及 `runJob` 校验/求解路由。
 *
 * 运行方式：
 *   # 1. 零配置离线运行（无 ESML_LIBRARY_PATH 时自动启用内置 ESML v3.0.1 / 3NF v2 演示库）
 *   node examples/02_node_library_and_3nf.ts
 *
 *   # 2. 挂载真实 Ai4Energy 标准组件库（支持通过环境变量或 --library 参数指定目录）
 *   ESML_LIBRARY_PATH=/path/to/esml-libraries node examples/02_node_library_and_3nf.ts
 *   node examples/02_node_library_and_3nf.ts --library /path/to/esml-libraries
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import {
  ESML_V3_NS,
  LuraLibrary,
  LuraLibraryError,
  Project,
  runJob,
  toStudioCatalogEntry,
  type Layout3nfJson,
  type LibraryCatalogData,
  type StudioCatalogEntry,
  type Visual3nfFileV2,
  type VisualVocabV2,
} from "../src/index.ts";

const CHILLER_ID = "06-buildings-hvac/hvac/electric-eir:ElectricEirChiller";
const TANK_ID = "06-buildings-hvac/hvac/stratified-thermal-storage-tank:StratifiedHotWaterTank";
const COMMUNITY_RUNTIME_SHA256 = "eb6ede4dd6d21df8b22d2b5949350545e5544bca2556f7b3bffb8f356749b3a3";
const COMMUNITY_RUNTIME_SHA256_WINDOWS = "2d7c17ab5c12375e679b8f7dde8be2ef0a948c7d123153fe5794e27d84758151";

/** 当未设置 ESML_LIBRARY_PATH 时，提供严格遵循标准库 v1/v2 架构的内存演示资源。 */
function buildFallbackAssets(): Map<string, { contentType: string; body: string }> {
  const catalog: LibraryCatalogData = {
    schema: "esml.library-catalog/v1",
    esml_version: "3.0.1",
    runtime_sha256: COMMUNITY_RUNTIME_SHA256,
    counts: { total: 2, community: 2, pro: 0, tasks: 2 },
    components: [
      {
        component_id: CHILLER_ID,
        domain: "06-buildings-hvac",
        discipline: "hvac",
        tier: "community",
        model_name: "ElectricEirChiller",
        esml_path: "06-buildings-hvac/hvac/electric-eir.esml",
        xml_path: "06-buildings-hvac/hvac/electric-eir.esml.xml",
        description: "700 kW 水冷离心式冷水机组三曲线稳态演示组件。",
        disclaimer: null,
        tasks: [{ name: "verify_steady", kind: "steady" }],
        variables: 12,
        fluids: ["water"],
        execution_profile: "community_local",
        param_defaults: { q_evap_nom: 700000, cop_nom: 5.8, T_chw_in: 285.15, T_cw_in: 303.15 },
      },
      {
        component_id: TANK_ID,
        domain: "06-buildings-hvac",
        discipline: "hvac",
        tier: "community",
        model_name: "StratifiedHotWaterTank",
        esml_path: "06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml",
        xml_path: "06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml.xml",
        description: "10 m^3 建筑暖通五层温度分层蓄热水箱演示组件。",
        disclaimer: null,
        tasks: [{ name: "verify_charging_stratification_sim", kind: "simulate" }],
        variables: 18,
        fluids: ["water"],
        execution_profile: "community_local",
        param_defaults: { mFlowNet: 0.8, tHotIn: 343.15, tColdIn: 308.15 },
      },
    ],
  };

  const vocab: VisualVocabV2 = {
    schema: "ai4e-visual-vocab/v2",
    esml_version: "3.0.1",
    grid_px: 24,
    port_snap_px: 12,
    media: {
      water: { label: "水", color: "#2E6FB8", studio_medium: "water", aliases: ["water"] },
      electric: { label: "电能", color: "#D97706", studio_medium: "electric", aliases: ["electric"] },
    },
    disciplines: {
      hvac: { label: "建筑暖通与热泵", short: "暖通", studio_category: "heatpump", aliases: ["hvac", "heatpump"] },
    },
    icon_keys: {
      CoolingCoil: { label: "冷水机组 / 表冷器" },
      HeatRecoveryUnit: { label: "蓄热水箱 / 换热回收单元" },
    },
  };

  const visual: Visual3nfFileV2 = {
    schema: "ai4e-visual-3nf/v2",
    domain: "06-buildings-hvac",
    esml_version: "3.0.1",
    grid_px: 24,
    port_snap_px: 12,
    bindings: [
      {
        component_id: CHILLER_ID,
        display_name: "700 kW 水冷离心式冷水机组通用三曲线与超载保护组件",
        short_desc: "水冷离心冷水机组",
        tag_prefix: "CH",
        icon_key: "CoolingCoil",
        default_size: { width: 96, height: 72 },
        composable: false,
        ports: [
          { id: "chw_in", label: "冷冻水进温", kind: "signal_in", esml_ref: "T_chw_in", medium: "water", side: "left", offset: 0.33, dir: "in" },
          { id: "chw_out", label: "冷冻水实际出温", kind: "signal_out", esml_ref: "T_chw_out_actual", medium: "water", side: "right", offset: 0.33, dir: "out" },
          { id: "cw_in", label: "冷却水进温", kind: "signal_in", esml_ref: "T_cw_in", medium: "water", side: "left", offset: 0.67, dir: "in" },
          { id: "cw_out", label: "冷却水出温", kind: "signal_out", esml_ref: "T_cw_out", medium: "water", side: "right", offset: 0.67, dir: "out" },
          { id: "elec_in", label: "输入电功率", kind: "signal_out", esml_ref: "p_elec", medium: "electric", side: "top", offset: 0.5, dir: "out" },
        ],
        badges: [
          { slot: "primary", esml_ref: "q_evap", label: "制冷负荷", unit: "W", format: ".3f" },
          { slot: "kpi", esml_ref: "cop_oper", label: "运行能效比", unit: "1", format: ".3f" },
        ],
        params: [
          { esml_ref: "q_evap_nom", label: "额定制冷容量", short_label: "额定冷量", unit: "W", display_unit: "kW", min: 100000, max: 10000000, step: 50000, hint: "冷水机组铭牌制冷量" },
          { esml_ref: "cop_nom", label: "额定满载能效比", short_label: "额定COP", unit: "1", min: 4.5, max: 7.2, step: 0.1, hint: "标准工况参考能效比" },
          { esml_ref: "T_chw_in", label: "冷冻水入口温度", short_label: "冷冻进温", unit: "K", display_unit: "degC", min: 280.15, max: 293.15, step: 0.5, hint: "末端回水进入蒸发器温度" },
          { esml_ref: "T_cw_in", label: "冷却水入口温度", short_label: "冷却进温", unit: "K", display_unit: "degC", min: 291.15, max: 308.15, step: 0.5, hint: "冷却塔回水进入冷凝器温度" },
        ],
      },
      {
        component_id: TANK_ID,
        display_name: "10 m^3 建筑暖通五层温度分层蓄热水箱",
        short_desc: "五层分层蓄热水箱",
        tag_prefix: "ST",
        icon_key: "HeatRecoveryUnit",
        default_size: { width: 96, height: 96 },
        composable: false,
        ports: [
          { id: "top_hot", label: "顶部热水进温", kind: "signal_in", esml_ref: "tHotIn", medium: "water", side: "left", offset: 0.25, dir: "in" },
          { id: "bot_cold", label: "底部回水进温", kind: "signal_in", esml_ref: "tColdIn", medium: "water", side: "left", offset: 0.75, dir: "in" },
          { id: "supply_out", label: "顶层供水温度", kind: "signal_out", esml_ref: "t1", medium: "water", side: "right", offset: 0.25, dir: "out" },
        ],
        badges: [
          { slot: "primary", esml_ref: "t1", label: "顶层水温", unit: "K", format: ".2f" },
          { slot: "secondary", esml_ref: "socThermal", label: "蓄热荷电率", unit: "1", format: ".3f" },
        ],
        params: [
          { esml_ref: "mFlowNet", label: "水箱净充放流量", short_label: "充放流量", unit: "kg/s", min: -2, max: 2, step: 0.1, hint: "正值蓄热、负值放热" },
          { esml_ref: "tHotIn", label: "顶部热水进温", short_label: "热水进温", unit: "K", display_unit: "degC", min: 313.15, max: 368.15, step: 2, hint: "热源供水温度" },
          { esml_ref: "tColdIn", label: "底部回水进温", short_label: "回水进温", unit: "K", display_unit: "degC", min: 293.15, max: 333.15, step: 2, hint: "低温回水温度" },
        ],
      },
    ],
  };

  const chillerEsml = [
    'esml ElectricEirChillerDemo version "3.0.1"',
    "",
    "model ElectricEirChiller {",
    "  param q_evap_nom : Power [W] = 700000.0",
    "  param cop_nom : Real = 5.8",
    "  var p_elec : Power [W] init 120000.0",
    "  eq e1 : p_elec = q_evap_nom / cop_nom",
    "}",
    "system S { inst chiller : ElectricEirChiller }",
    "task verify_steady : steady (system=S) { obs chiller.p_elec }",
    "",
  ].join("\n");

  const chillerXml = `<?xml version="1.0" encoding="UTF-8"?>\n<esml xmlns="${ESML_V3_NS}" schema="esml/v3" name="ElectricEirChillerDemo" version="3.0.1"/>\n`;

  const tankEsml = [
    'esml StratifiedHotWaterTankDemo version "3.0.1"',
    "",
    "model StratifiedHotWaterTank {",
    "  param tHotIn : Temperature [K] = 343.15",
    "  param tau : Time [s] = 600.0",
    "  var t1 : Temperature [K] init 315.15",
    "  eq e1 : der(t1) = (tHotIn - t1) / tau",
    "}",
    "system S { inst tank : StratifiedHotWaterTank }",
    "task verify_charging_stratification_sim : simulate (system=S) { tspan 0.0s .. 1800.0s\n  obs tank.t1 }",
    "",
  ].join("\n");

  const tankXml = `<?xml version="1.0" encoding="UTF-8"?>\n<esml xmlns="${ESML_V3_NS}" schema="esml/v3" name="StratifiedHotWaterTankDemo" version="3.0.1"/>\n`;

  return new Map([
    ["catalog.json", { contentType: "application/json; charset=utf-8", body: JSON.stringify(catalog, null, 2) }],
    ["schemas/visual-vocab.v2.json", { contentType: "application/json; charset=utf-8", body: JSON.stringify(vocab, null, 2) }],
    ["06-buildings-hvac/visual-3nf.json", { contentType: "application/json; charset=utf-8", body: JSON.stringify(visual, null, 2) }],
    ["06-buildings-hvac/hvac/electric-eir.esml", { contentType: "text/plain; charset=utf-8", body: chillerEsml }],
    ["06-buildings-hvac/hvac/electric-eir.esml.xml", { contentType: "application/xml; charset=utf-8", body: chillerXml }],
    ["06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml", { contentType: "text/plain; charset=utf-8", body: tankEsml }],
    ["06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml.xml", { contentType: "application/xml; charset=utf-8", body: tankXml }],
  ]);
}

function resolveLibraryDir(): string | null {
  const idx = process.argv.indexOf("--library");
  if (idx >= 0 && process.argv[idx + 1]) {
    const cliDir = path.resolve(process.argv[idx + 1]);
    if (fs.existsSync(path.join(cliDir, "catalog.json"))) return cliDir;
    throw new Error(`指定的 --library 目录缺少 catalog.json：${cliDir}`);
  }
  const envRoot = (process.env.ESML_LIBRARY_PATH || "").split(path.delimiter)[0]?.trim();
  if (envRoot && fs.existsSync(path.join(envRoot, "catalog.json"))) {
    return path.resolve(envRoot);
  }
  return null;
}

/** 启动与浏览器同构的自托管 /library 与 /v1/jobs 本地 HTTP 服务。 */
async function startLocalLibraryAndJobServer(libDir: string | null) {
  const fallback = libDir ? null : buildFallbackAssets();
  const server = http.createServer((req, res) => {
    const method = req.method || "GET";
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");

    if (method === "GET" && reqUrl.pathname.startsWith("/library/")) {
      const rel = decodeURIComponent(reqUrl.pathname.slice("/library/".length)).replace(/^\/+/, "");
      if (libDir) {
        const abs = path.resolve(libDir, rel);
        if (!abs.startsWith(libDir + path.sep) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
        const ct = abs.endsWith(".json")
          ? "application/json; charset=utf-8"
          : abs.endsWith(".xml")
            ? "application/xml; charset=utf-8"
            : "text/plain; charset=utf-8";
        res.writeHead(200, { "Content-Type": ct });
        res.end(fs.readFileSync(abs));
        return;
      }
      const hit = fallback?.get(rel);
      if (!hit) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      res.writeHead(200, { "Content-Type": hit.contentType });
      res.end(hit.body);
      return;
    }

    if (method === "POST" && reqUrl.pathname === "/v1/jobs") {
      let body = "";
      req.on("data", (c) => {
        body += String(c);
      });
      req.on("end", () => {
        const payload = JSON.parse(body) as { mode?: string; task?: string };
        if (payload.mode === "check") {
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ ok: true, mode: "check", diagnostics: [] }));
          return;
        }
        res.writeHead(202, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ job_id: "lib-job-01", status: "succeeded", task: payload.task }));
      });
      return;
    }

    if (method === "GET" && reqUrl.pathname === "/v1/jobs/lib-job-01") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ job_id: "lib-job-01", status: "succeeded" }));
      return;
    }

    if (method === "GET" && reqUrl.pathname === "/v1/jobs/lib-job-01/result") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          result: {
            observables: { "chiller.cop_oper": 5.8, "chiller.p_elec": 120689.655 },
            objective: null,
            details: { source: "local-demo-stub" },
          },
        }),
      );
      return;
    }

    res.writeHead(404);
    res.end("Not Found");
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address() as AddressInfo;
  return {
    origin: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

async function main(): Promise<void> {
  console.log("=== Ai4Energy Lura.ts 示例 02：标准组件库加载、Studio 适配与 3NF 布局转换 ===");

  const libDir = resolveLibraryDir();
  console.log(
    libDir
      ? `[数据源] 真实标准组件库目录：${libDir}`
      : "[数据源] 零配置内置 ESML v3.0.1 / 3NF v2 演示库（设置 ESML_LIBRARY_PATH 可联调完整标准库）",
  );

  const srv = await startLocalLibraryAndJobServer(libDir);
  try {
    // 1. 通过标准 HTTP 自托管路径初始化 LuraLibrary（与浏览器生产部署完全一致）
    const lib = new LuraLibrary(`${srv.origin}/library`);
    const catalog = await lib.loadCatalog();
    const vocab = await lib.loadVocab();
    assert.equal(catalog.esml_version, "3.0.1");
    assert.ok(vocab && vocab.schema === "ai4e-visual-vocab/v2");
    console.log(
      `[1] catalog.json 已加载：esml_version=${catalog.esml_version} | 组件总数=${catalog.components.length} | runtime_sha256=${catalog.runtime_sha256 ?? "(未声明)"}`,
    );

    // 2. 中文关键词 + 学科 + 社区层级检索
    const hits = await lib.search("冷水机组", { discipline: "hvac", tier: "community" });
    assert.ok(hits.some((h) => h.component_id === CHILLER_ID));
    console.log(`[2] 检索“冷水机组”（discipline=hvac, tier=community）命中 ${hits.length} 项，首项：${hits[0].display_name}`);

    // 3. 并行加载两个社区暖通组件，并无损适配为 StudioCatalogEntry
    const [chillerComp, tankComp] = await Promise.all([lib.load(CHILLER_ID), lib.load(TANK_ID)]);
    assert.ok(chillerComp.esml.includes("model ElectricEirChiller"));
    assert.ok(chillerComp.xml.includes(ESML_V3_NS));
    assert.ok(tankComp.esml.includes("model StratifiedHotWaterTank"));

    const chillerEntry = toStudioCatalogEntry(chillerComp);
    const tankEntry = toStudioCatalogEntry(tankComp);
    assert.equal(chillerEntry.category, "heatpump");
    assert.equal(chillerEntry.icon_key, "CoolingCoil");
    assert.equal(tankEntry.icon_key, "HeatRecoveryUnit");
    for (const p of [...chillerEntry.ports, ...tankEntry.ports]) {
      assert.equal(p.name, p.label, "适配后的端口 name 必须与中文 label 一致");
    }

    // 强类型映射表：Record<string, StudioCatalogEntry> 可直接作为 CatalogEntryLike 传入 Project
    const catalogByKind: Record<string, StudioCatalogEntry> = {
      [chillerEntry.kind]: chillerEntry,
      [tankEntry.kind]: tankEntry,
    };
    console.log(
      `[3] Studio 适配完成：${chillerEntry.name}（${chillerEntry.ports.length} 端口，${Object.keys(chillerEntry.defaultParams).length} 参数） + ${tankEntry.name}（${tankEntry.ports.length} 端口）`,
    );

    // 4. 在 Project 中组建双设备画布拓扑并验证端口合法性过滤，导出强类型 Layout3nfJson
    const proj = new Project("HvacChilledWaterLoop", {
      title: "建筑冷站与分层蓄能水箱 3NF 拓扑",
      templateId: "hvac-chiller-tank",
      industry: "建筑暖通与综合能源",
    })
      .addNode({
        id: "chiller_1",
        kind: chillerEntry.kind,
        tag: "CH-01",
        label: chillerEntry.shortDesc,
        x: 168.4,
        y: 192.6,
        params: {
          q_evap_nom: chillerEntry.defaultParams.q_evap_nom?.value ?? 700000,
          cop_nom: chillerEntry.defaultParams.cop_nom?.value ?? 5.8,
        },
      })
      .addNode({
        id: "tank_1",
        kind: tankEntry.kind,
        tag: "ST-01",
        label: tankEntry.shortDesc,
        x: 456.2,
        y: 192.1,
        params: {
          mFlowNet: tankEntry.defaultParams.mFlowNet?.value ?? 0.8,
          tColdIn: tankEntry.defaultParams.tColdIn?.value ?? 308.15,
        },
      })
      // 合法端口连接：接受
      .connect("chiller_1.chw_out", "tank_1.bot_cold", "water", catalogByKind)
      .connect("tank_1.supply_out", "chiller_1.chw_in", "water", catalogByKind)
      // 非法端口名与自环连接：自动拦截
      .connect("chiller_1.invalid_port", "tank_1.bot_cold", "water", catalogByKind)
      .connect("chiller_1.chw_out", "chiller_1.chw_in", "water", catalogByKind);

    const layout: Layout3nfJson = proj.toLayoutJson(catalogByKind);
    assert.equal(layout.schema, "esml-studio-layout/3nf/v3.0");
    assert.equal(layout.xmlns, ESML_V3_NS);
    assert.equal(layout.nodes.length, 2);
    assert.equal(layout.edges.length, 2, "非法端口与自环连接必须被过滤");
    assert.equal(layout.nodes[0].x, 168, "坐标应自动四舍五入为像素整数");
    assert.ok(layout.visualElements?.[CHILLER_ID]?.badges?.length);
    assert.ok(layout.parameterUnits?.[CHILLER_ID]?.q_evap_nom?.displayUnit === "kW");
    assert.ok(layout.parameters.some((p) => p.nodeId === "chiller_1" && p.key === "q_evap_nom" && p.displayUnit === "kW"));

    console.log(
      `[4] 3NF 布局 JSON 导出成功：schema=${layout.schema} | nodes=${layout.nodes.length} | edges=${layout.edges.length} | parameters=${layout.parameters.length} | visualElements=${Object.keys(layout.visualElements ?? {}).length}`,
    );

    // 5. runJob 远端校验（check）、远端求解（run）与错误码契约验证
    await assert.rejects(
      () => runJob(chillerComp, { backend: "local" }),
      (err: unknown) => err instanceof LuraLibraryError && err.code === "LURA-LIB-002",
    );
    await assert.rejects(
      () => runJob({ ...chillerComp, isEncrypted: true }, { backend: "local" }),
      (err: unknown) => err instanceof LuraLibraryError && err.code === "LURA-LIB-003",
    );

    const checkRes = await runJob(chillerComp, {
      mode: "check",
      task: "verify_steady",
      server: srv.origin,
      apiKey: "demo-token",
    });
    assert.equal(checkRes.ok, true);

    const runRes = await runJob(chillerComp, {
      mode: "run",
      task: "verify_steady",
      server: srv.origin,
      apiKey: "demo-token",
    });
    assert.equal(runRes.ok, true);
    assert.equal(runRes.jobId, "lib-job-01");
    console.log(
      `[5] runJob 路由与错误码验证通过：check.ok=${checkRes.ok} | run.observables=${JSON.stringify(runRes.observables)}`,
    );

    console.log("\n示例 02 全部断言验证通过。");
  } finally {
    await srv.close();
  }
}

await main();
