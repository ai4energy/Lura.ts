#!/usr/bin/env node
/**
 * 零依赖 Node.js 24 本地预览服务器：
 * 为 examples/03_browser_studio_demo.html 提供同源静态资源（dist/lura.js）与 /library/* 标准库接口。
 *
 * 用法：
 *   # 交互启动（默认监听 http://127.0.0.1:4173）
 *   node examples/03_browser_preview_server.mjs
 *
 *   # 挂载真实 Ai4Energy 标准组件库目录
 *   ESML_LIBRARY_PATH=/path/to/esml-libraries node examples/03_browser_preview_server.mjs
 *
 *   # 自动化自检模式（启动临时端口 -> 校验页面、dist/lura.js 与 /library/catalog.json -> 自动退出）
 *   node examples/03_browser_preview_server.mjs --check
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const COMMUNITY_RUNTIME_SHA256 = "eb6ede4dd6d21df8b22d2b5949350545e5544bca2556f7b3bffb8f356749b3a3";
const COMMUNITY_RUNTIME_SHA256_WINDOWS = "2d7c17ab5c12375e679b8f7dde8be2ef0a948c7d123153fe5794e27d84758151";

function resolveLibraryDir() {
  const idx = process.argv.indexOf("--library");
  if (idx >= 0 && process.argv[idx + 1]) {
    const dir = path.resolve(process.argv[idx + 1]);
    if (fs.existsSync(path.join(dir, "catalog.json"))) return dir;
  }
  const envRoot = (process.env.ESML_LIBRARY_PATH || "").split(path.delimiter)[0]?.trim();
  if (envRoot && fs.existsSync(path.join(envRoot, "catalog.json"))) {
    return path.resolve(envRoot);
  }
  return null;
}

function getContentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) return "text/javascript; charset=utf-8";
  if (filePath.endsWith(".json")) return "application/json; charset=utf-8";
  if (filePath.endsWith(".xml")) return "application/xml; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  return "text/plain; charset=utf-8";
}

function buildFallbackLibrary() {
  const chillerId = "06-buildings-hvac/hvac/electric-eir:ElectricEirChiller";
  const tankId = "06-buildings-hvac/hvac/stratified-thermal-storage-tank:StratifiedHotWaterTank";
  return new Map([
    [
      "catalog.json",
      JSON.stringify(
        {
          schema: "esml.library-catalog/v1",
          esml_version: "3.0.1",
          runtime_sha256: COMMUNITY_RUNTIME_SHA256,
          counts: { total: 2, community: 2, pro: 0, tasks: 2 },
          components: [
            {
              component_id: chillerId,
              domain: "06-buildings-hvac",
              discipline: "hvac",
              tier: "community",
              model_name: "ElectricEirChiller",
              esml_path: "06-buildings-hvac/hvac/electric-eir.esml",
              xml_path: "06-buildings-hvac/hvac/electric-eir.esml.xml",
              description: "700 kW 水冷离心式冷水机组演示组件。",
              disclaimer: null,
              tasks: [{ name: "verify_steady", kind: "steady" }],
              param_defaults: { q_evap_nom: 700000, cop_nom: 5.8 },
            },
            {
              component_id: tankId,
              domain: "06-buildings-hvac",
              discipline: "hvac",
              tier: "community",
              model_name: "StratifiedHotWaterTank",
              esml_path: "06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml",
              xml_path: "06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml.xml",
              description: "10 m^3 建筑暖通五层温度分层蓄热水箱演示组件。",
              disclaimer: null,
              tasks: [{ name: "verify_charging_stratification_sim", kind: "simulate" }],
              param_defaults: { mFlowNet: 0.8, tColdIn: 308.15 },
            },
          ],
        },
        null,
        2,
      ),
    ],
    [
      "schemas/visual-vocab.v2.json",
      JSON.stringify(
        {
          schema: "ai4e-visual-vocab/v2",
          esml_version: "3.0.1",
          grid_px: 24,
          port_snap_px: 12,
          media: {
            water: { label: "水", color: "#2E6FB8", studio_medium: "water", aliases: ["water"] },
            electric: { label: "电能", color: "#D97706", studio_medium: "electric", aliases: ["electric"] },
          },
          disciplines: {
            hvac: { label: "建筑暖通与热泵", short: "暖通", studio_category: "heatpump", aliases: ["hvac"] },
          },
          icon_keys: {
            CoolingCoil: { label: "冷水机组 / 表冷器" },
            HeatRecoveryUnit: { label: "蓄热水箱" },
          },
        },
        null,
        2,
      ),
    ],
    [
      "06-buildings-hvac/visual-3nf.json",
      JSON.stringify(
        {
          schema: "ai4e-visual-3nf/v2",
          domain: "06-buildings-hvac",
          esml_version: "3.0.1",
          grid_px: 24,
          port_snap_px: 12,
          bindings: [
            {
              component_id: chillerId,
              display_name: "700 kW 水冷离心式冷水机组通用三曲线与超载保护组件",
              short_desc: "水冷离心冷水机组",
              tag_prefix: "CH",
              icon_key: "CoolingCoil",
              default_size: { width: 96, height: 72 },
              composable: false,
              ports: [
                { id: "chw_in", label: "冷冻水进温", kind: "signal_in", esml_ref: "T_chw_in", medium: "water", side: "left", offset: 0.33, dir: "in" },
                { id: "chw_out", label: "冷冻水实际出温", kind: "signal_out", esml_ref: "T_chw_out_actual", medium: "water", side: "right", offset: 0.33, dir: "out" },
              ],
              badges: [{ slot: "primary", esml_ref: "q_evap", label: "制冷负荷", unit: "W", format: ".3f" }],
              params: [
                { esml_ref: "q_evap_nom", label: "额定制冷容量", short_label: "额定冷量", unit: "W", display_unit: "kW", min: 100000, max: 10000000, step: 50000, hint: "铭牌制冷量" },
                { esml_ref: "cop_nom", label: "额定满载能效比", short_label: "额定COP", unit: "1", min: 4.5, max: 7.2, step: 0.1, hint: "参考能效比" },
              ],
            },
            {
              component_id: tankId,
              display_name: "10 m^3 建筑暖通五层温度分层蓄热水箱",
              short_desc: "五层分层蓄热水箱",
              tag_prefix: "ST",
              icon_key: "HeatRecoveryUnit",
              default_size: { width: 96, height: 96 },
              composable: false,
              ports: [
                { id: "bot_cold", label: "底部回水进温", kind: "signal_in", esml_ref: "tColdIn", medium: "water", side: "left", offset: 0.75, dir: "in" },
                { id: "supply_out", label: "顶层供水温度", kind: "signal_out", esml_ref: "t1", medium: "water", side: "right", offset: 0.25, dir: "out" },
              ],
              badges: [{ slot: "primary", esml_ref: "t1", label: "顶层水温", unit: "K", format: ".2f" }],
              params: [
                { esml_ref: "mFlowNet", label: "水箱净充放流量", short_label: "充放流量", unit: "kg/s", min: -2, max: 2, step: 0.1, hint: "正蓄负放" },
              ],
            },
          ],
        },
        null,
        2,
      ),
    ],
    [
      "06-buildings-hvac/hvac/electric-eir.esml",
      'esml ElectricEirChillerDemo version "3.0.1"\nmodel ElectricEirChiller { param q_evap_nom : Power [W] = 700000.0 }\n',
    ],
    [
      "06-buildings-hvac/hvac/electric-eir.esml.xml",
      '<?xml version="1.0" encoding="UTF-8"?>\n<esml xmlns="https://www.ai4energy.cn/esml/v3" schema="esml/v3" name="ElectricEirChillerDemo" version="3.0.1"/>\n',
    ],
    [
      "06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml",
      'esml StratifiedHotWaterTankDemo version "3.0.1"\nmodel StratifiedHotWaterTank { param mFlowNet : MassFlow [kg/s] = 0.8 }\n',
    ],
    [
      "06-buildings-hvac/hvac/stratified-thermal-storage-tank.esml.xml",
      '<?xml version="1.0" encoding="UTF-8"?>\n<esml xmlns="https://www.ai4energy.cn/esml/v3" schema="esml/v3" name="StratifiedHotWaterTankDemo" version="3.0.1"/>\n',
    ],
  ]);
}

function createServer(libDir) {
  const fallback = libDir ? null : buildFallbackLibrary();
  return http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === "/") {
      res.writeHead(302, { Location: "/examples/03_browser_studio_demo.html" });
      res.end();
      return;
    }

    if (pathname.startsWith("/library/")) {
      const rel = pathname.slice("/library/".length).replace(/^\/+/, "");
      if (libDir) {
        const abs = path.resolve(libDir, rel);
        if (!abs.startsWith(libDir + path.sep) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
        res.writeHead(200, { "Content-Type": getContentType(abs) });
        res.end(fs.readFileSync(abs));
        return;
      }
      const body = fallback?.get(rel);
      if (body === undefined) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      res.writeHead(200, { "Content-Type": getContentType(rel) });
      res.end(body);
      return;
    }

    // 仅允许访问 dist/ 与 examples/ 下的静态演示文件
    if (pathname.startsWith("/dist/") || pathname.startsWith("/examples/")) {
      const abs = path.resolve(repoRoot, pathname.slice(1));
      if (!abs.startsWith(repoRoot + path.sep) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      res.writeHead(200, { "Content-Type": getContentType(abs) });
      res.end(fs.readFileSync(abs));
      return;
    }

    res.writeHead(404);
    res.end("Not Found");
  });
}

const isCheck = process.argv.includes("--check");
const libDir = resolveLibraryDir();
const server = createServer(libDir);

if (isCheck) {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const htmlResp = await fetch(`${base}/examples/03_browser_studio_demo.html`);
    assert.equal(htmlResp.status, 200);
    const html = await htmlResp.text();
    assert.ok(html.includes('from "../dist/lura.js"'));
    assert.ok(!/https?:\/\/[^"']*(cdn|unpkg|jsdelivr)/i.test(html), "禁止引入外部 CDN");

    const jsResp = await fetch(`${base}/dist/lura.js`);
    assert.equal(jsResp.status, 200);
    const js = await jsResp.text();
    assert.ok(js.includes("export class LuraLibrary"));

    const catResp = await fetch(`${base}/library/catalog.json`);
    assert.equal(catResp.status, 200);
    const cat = await catResp.json();
    assert.equal(cat.esml_version, "3.0.1");
    assert.ok(Array.isArray(cat.components) && cat.components.length >= 2);

    console.log(
      `浏览器预览服务自检通过：HTML=200 | dist/lura.js=${Buffer.byteLength(js)}B | /library/catalog.json=${cat.components.length} 组件（数据源：${libDir ?? "内置演示库"}）`,
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
} else {
  const port = Number(process.env.PORT || 4173);
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  console.log(`Ai4Energy Lura.ts 浏览器交互预览已启动：http://127.0.0.1:${port}/examples/03_browser_studio_demo.html`);
  console.log(`标准组件库来源：${libDir ?? "内置演示库（设置 ESML_LIBRARY_PATH 可挂载完整标准库）"}`);
}
