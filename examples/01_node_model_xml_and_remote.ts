/**
 * Node.js 24 原生直跑示例 01：
 * ESML v3.0.1 声明式建模、Dim8 量纲推导、规范 ESML-T / XML 导出与远端 `/v1/jobs` 求解闭环。
 *
 * 运行方式：
 *   # 离线默认模式（启动本地临时回环 /v1/jobs 桩服务完成完整 HTTP 提交-轮询-取结果闭环）
 *   node examples/01_node_model_xml_and_remote.ts
 *
 *   # 联调真实远端求解服务（ESML_SERVER_URL 仅用于远端求解，不用于下载）
 *   ESML_SERVER_URL=https://solve.ai4energy.cn ESML_API_KEY=<token> \
 *     node examples/01_node_model_xml_and_remote.ts --live
 */
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  ESML_V3_NS,
  Model,
  inferTypeFromUnit,
  resolveEsmlHost,
  type SolveResult,
} from "../src/index.ts";

interface MockServerHandle {
  url: string;
  requests: string[];
  close(): Promise<void>;
}

/** 启动本地临时 /v1/jobs 模拟服务，完整演示提交 -> 轮询 -> 取结果 HTTP 交互。 */
async function startMockEsmlServer(): Promise<MockServerHandle> {
  const requests: string[] = [];
  const pollCount = new Map<string, number>();

  const server = http.createServer((req, res) => {
    const method = req.method || "GET";
    const reqUrl = req.url || "/";
    requests.push(`${method} ${reqUrl}`);

    if (method === "POST" && reqUrl === "/v1/jobs") {
      let body = "";
      req.on("data", (chunk) => {
        body += String(chunk);
      });
      req.on("end", () => {
        const parsed = JSON.parse(body) as { source_esml?: string; task?: string; filename?: string };
        assert.ok(parsed.source_esml && parsed.source_esml.includes('version "3.0.1"'));
        const jobId = "demo-job-001";
        pollCount.set(jobId, 0);
        res.writeHead(202, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ job_id: jobId, status: "running", task: parsed.task ?? "lura_steady" }));
      });
      return;
    }

    if (method === "GET" && reqUrl === "/v1/jobs/demo-job-001") {
      const n = (pollCount.get("demo-job-001") ?? 0) + 1;
      pollCount.set("demo-job-001", n);
      const status = n >= 2 ? "succeeded" : "running";
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ job_id: "demo-job-001", status }));
      return;
    }

    if (method === "GET" && reqUrl === "/v1/jobs/demo-job-001/result") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          ok: true,
          result: {
            observables: {
              "m.P_out": 1.05,
              "m.T_out": 325.15,
            },
            objective: null,
            details: {
              solver: "mock-steady-newton",
              iterations: 3,
              residual_inf: 1.2e-14,
            },
          },
        }),
      );
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: `未知路由：${reqUrl}` }));
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${addr.port}`,
    requests,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

async function main(): Promise<void> {
  console.log("=== Ai4Energy Lura.ts 示例 01：声明式建模、XML 规范导出与远端求解闭环 ===");

  // 1. 稳态压降与温升模型（自动根据单位推导 Dim8 物理量类型）
  assert.equal(inferTypeFromUnit("MPa"), "Pressure");
  assert.equal(inferTypeFromUnit("kPa"), "Pressure");
  assert.equal(inferTypeFromUnit("K"), "Temperature");

  const heater = new Model("HeaterPressureBalance")
    .param("P_in", 1.2, "MPa")
    .param("dP", 150.0, "kPa")
    .param("T_in", 300.15, "K")
    .param("dT", 25.0, "K")
    .var("P_out", 1.0, { unit: "MPa", lb: 0.1, ub: 2.0 })
    .var("T_out", 320.0, { unit: "K" })
    .equation("P_out = P_in - dP")
    .equation("T_out = T_in + dT")
    .task({ name: "design_point", kind: "steady", obs: ["P_out", "T_out"] });

  const esmlText = heater.toEsml();
  const xmlText = heater.toXml();
  assert.equal(heater.inferMode(), "steady");
  assert.ok(esmlText.includes('esml HeaterPressureBalance version "3.0.1"'));
  assert.ok(esmlText.includes("param P_in : Pressure [MPa] = 1.2"));
  assert.ok(xmlText.includes(`xmlns="${ESML_V3_NS}"`));
  assert.ok(xmlText.includes("<?esml-t-canonical"));
  console.log("\n[1] 已生成稳态模型 ESML-T（前 10 行）：");
  console.log(esmlText.split("\n").slice(0, 10).join("\n"));

  // 2. 双机组经济调度优化模型（自动推导 optimize 模式、同量纲上下界与纯决策等式约束保护）
  const dispatch = new Model("ParkEconomicDispatch")
    .param("load_kW", 100.0, "kW")
    .param("P_ref", 1.0, "kW")
    .var("P_g1", 50.0, { lb: 10.0, ub: 80.0, unit: "kW", decision: true })
    .var("P_g2", 50.0, { lb: 15.0, ub: 70.0, unit: "kW", decision: true })
    .var("total_cost", 1200.0, { decision: false })
    .equation("P_g1 + P_g2 = load_kW")
    .equation(
      "total_cost = 0.02 * (P_g1 / P_ref)^2 + 12.0 * (P_g1 / P_ref) + 0.03 * (P_g2 / P_ref)^2 + 10.0 * (P_g2 / P_ref)",
    )
    .minimize("total_cost");

  assert.equal(dispatch.inferMode(), "optimize");
  const optEsml = dispatch.toEsml();
  assert.ok(optEsml.includes("decision var P_g1 : Power [kW]"));
  assert.ok(optEsml.includes("con e1 : P_g1 + P_g2 = load_kW"));
  assert.ok(optEsml.includes("var total_cost : Real init 1200.0"));
  assert.ok(optEsml.includes("obj min obj1 : obj_expr_1"));
  console.log("\n[2] 优化模型推导成功：mode =", dispatch.inferMode(), "| 字节数 =", Buffer.byteLength(optEsml));

  // 3. 验证 .esmlx 加密导出商业版守卫（携带跨语言统一错误码 [LURA-LIB-003]）
  assert.throws(() => heater.toEsmlx({ recipientKey: "demo-pub" }), /\[LURA-LIB-003\].*商业版及旗舰求解内核/);
  console.log("[3] .esmlx 商业授权边界守卫（[LURA-LIB-003]）校验通过。");

  // 4. 远端 /v1/jobs 求解闭环与 AbortController 主动取消区分
  const useLive = process.argv.includes("--live");
  if (useLive) {
    const liveHost = resolveEsmlHost();
    console.log(`\n[4] 联调真实远端服务：${liveHost}`);
    const sol: SolveResult = await heater.solve({ host: liveHost, task: "design_point", timeoutMs: 30_000 });
    assert.equal(sol.ok, true);
    console.log("    远端求解收敛：", JSON.stringify(sol.observables));
  } else {
    const mock = await startMockEsmlServer();
    try {
      console.log(`\n[4] 启动本地临时 /v1/jobs 模拟服务：${mock.url}`);
      const sol: SolveResult = await heater.solve({
        host: mock.url,
        task: "design_point",
        apiKey: "demo-token",
        timeoutMs: 5_000,
      });
      assert.equal(sol.ok, true);
      assert.equal(sol.backend, "remote");
      assert.equal(sol.jobId, "demo-job-001");
      assert.ok(Math.abs(sol.observables["m.P_out"] - 1.05) < 1e-12);
      assert.ok(Math.abs(sol.values.P_out - 1.05) < 1e-12);
      assert.ok(Math.abs(sol.observables["m.T_out"] - 325.15) < 1e-12);
      assert.ok(Math.abs(sol.values.T_out - 325.15) < 1e-12);
      console.log("    提交-轮询-取结果请求序列：", mock.requests.join(" -> "));
      console.log("    求解观测量结果：", JSON.stringify(sol.observables));

      // 验证外部 AbortSignal 主动取消会立即抛出 AbortError（区别于内部 ESML_TIMEOUT）
      const ac = new AbortController();
      ac.abort();
      await assert.rejects(
        () => heater.solve({ host: mock.url, signal: ac.signal }),
        (err: unknown) => err instanceof DOMException && err.name === "AbortError",
      );
      console.log("    外部 AbortSignal 主动取消区分（AbortError）校验通过。");
    } finally {
      await mock.close();
    }
  }

  console.log("\n示例 01 全部断言验证通过。");
}

await main();
