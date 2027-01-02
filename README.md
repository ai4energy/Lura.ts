# Lura.ts · ESML v3.0.1 零依赖 TypeScript / JavaScript 建模库

> **核心理念**：`ESML Studio = Lura.ts（核心建模与 ESML 协议前端库） + Vue/React 拖拉拽画布（纯 UI 表现层）`。  
> 拖拉拽节点与连线属于 UI 框架（Vue 或 React 随时可换），而物理建模语义、自动单位推导、规范 XML 导出（`https://www.ai4energy.cn/esml/v3`）、3NF 画布布局转换、标准组件库加载以及远端 `ESML_SERVER_URL`（`/v1/jobs`，仅用于远端求解）全部沉淀在零依赖的 **`Lura.ts`** 中。

## 安装

```bash
npm install @ai4energy/lura   # 需要 Node.js >= 22.6（推荐 Node.js 24）
```

浏览器可直接通过原生 `<script type="module">` 引用构建产物 `dist/lura.js`（零依赖 ESM 单文件，零外链 CDN）；发行包同时自带单文件类型声明 `dist/lura.d.ts`，TypeScript 消费方在默认 `tsconfig.json` 下开箱即用，无需开启 `allowImportingTsExtensions`。

## 快速上手

> **环境差异说明**：`Node.js` 的内置 `fetch` 必须使用**完整 URL**（如 `http://127.0.0.1:8080/library`）或通过自定义 `fetchFn` 读取本地 `ESML_LIBRARY_PATH`；相对路径 `"/library"` 仅适用于浏览器同源工作台。以下按运行环境分别给出可直接复制运行的示例。

### 1. Node.js 快速上手（本地建模与规范导出，零网络零报错直跑）

保存为 `quickstart.ts` 后执行 `node quickstart.ts`（Node.js 24 原生支持 TypeScript），无需配置任何服务即可完成建模、热物性表达式生成、规范 XML 导出与 3NF 布局生成：

```ts
import {
  Model,
  Project,
  propsExpr,
  type Layout3nfJson,
} from "@ai4energy/lura";

// 声明式建模：param 同时支持位置单位或 { unit } 对象，自动规范化 °C / m3 等单位别名
const m = new Model("HeaterBalance")
  .param("P_in", 1.2, "MPa")
  .param("dP", 150, { unit: "kPa" })
  .var("P_out", 1.0, { unit: "MPa", lb: 0.1, ub: 2.0 })
  .equation("P_out = P_in - dP");

console.log(m.toXml()); // 自动携带 xmlns="https://www.ai4energy.cn/esml/v3"

// 热物性符号调用辅助（与 pylura / Lura.jl 对齐）
const hExpr = propsExpr("h", "water", { T: "T_steam", p: "p_steam" });
console.log("物性表达式:", hExpr); // -> "props.tp_water_h(T_steam, p_steam)"

// 与前端框架解耦的 3NF 画布布局 JSON 导出
const layout: Layout3nfJson = new Project("HvacStudio")
  .addNode({ id: "chiller_1", kind: "ElectricEirChiller", x: 168, y: 192, params: { cop_nom: 5.8 } })
  .toLayoutJson();
console.log("3NF 节点数:", layout.nodes.length);

// 可选：配置 ESML_SERVER_URL 与 ESML_API_KEY 后触发远端 /v1/jobs 求解
// 运行示例：ESML_SERVER_URL=https://solve.ai4energy.cn ESML_API_KEY=<token> node quickstart.ts
// 离线本地桥接/模拟服务演示见：node examples/01_node_model_xml_and_remote.ts
if (process.env.ESML_SERVER_URL) {
  const sol = await m.solve();
  console.log("P_out =", sol.values.P_out); // 跨语言统一规范短键读取（自动剥离 m. 与 [MPa]）
}
```

### 2. Node.js 加载标准组件库（完整 HTTP URL 或本地 `ESML_LIBRARY_PATH`）

在 Node.js 中使用 `LuraLibrary` 时，请按部署方式二选一（**切勿**直接传入浏览器同源相对路径 `"/library"`）：

```ts
import fs from "node:fs";
import path from "node:path";
import { LuraLibrary, Project, toStudioCatalogEntry, type Layout3nfJson } from "@ai4energy/lura";

// 方式 A：连接完整 HTTP 地址（例如本地自托管服务 http://127.0.0.1:8080/library，
// 也可先运行 `PORT=8080 node examples/03_browser_preview_server.mjs` 拉起本地标准库服务）
const libFromHttp = new LuraLibrary("http://127.0.0.1:8080/library");

// 方式 B：直接读取本地 ESML_LIBRARY_PATH 目录（通过自定义 fetchFn 零 HTTP 服务加载）
function createLocalLibrary(libDir: string): LuraLibrary {
  return new LuraLibrary("http://local.esml/library", {
    fetchFn: async (input) => {
      const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const rel = new URL(rawUrl).pathname.replace(/^\/library\/?/, "");
      const abs = path.resolve(libDir, rel);
      if (!abs.startsWith(path.resolve(libDir) + path.sep) || !fs.existsSync(abs)) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(fs.readFileSync(abs, "utf8"), { status: 200 });
    },
  });
}

const lib = process.env.ESML_LIBRARY_PATH
  ? createLocalLibrary(process.env.ESML_LIBRARY_PATH)
  : libFromHttp;

const comp = await lib.load("06-buildings-hvac/hvac/electric-eir:ElectricEirChiller");
const entry = toStudioCatalogEntry(comp);
const layout: Layout3nfJson = new Project("HvacStudio")
  .addNode({ id: "chiller_1", kind: entry.kind, x: 168, y: 192, params: { cop_nom: 5.8 } })
  .toLayoutJson({ [entry.kind]: entry });
console.log("已加载组件:", entry.name, "3NF 布局版本:", layout.schemaVersion);
// 可选远端求解（需配置 ESML_SERVER_URL 与 ESML_API_KEY）：
// const res = await comp.run({ server: process.env.ESML_SERVER_URL });
```

> 若尚未启动本地 HTTP 服务或未下载标准库目录，可直接运行内置演示闭环：`node examples/02_node_library_and_3nf.ts`（支持自动回退内置演示库，也支持挂载 `ESML_LIBRARY_PATH`）。

### 3. 浏览器同源工作台（`/library` + 原生 `<script type="module">`）

在浏览器同源页面（ESML Studio、Vue/React 工作台或 `node examples/03_browser_preview_server.mjs` 本地预览页）中，可直接引用 `dist/lura.js` 并使用同源相对路径 `"/library"`：

```html
<script type="module">
  import { LuraLibrary, Project, toStudioCatalogEntry } from "/dist/lura.js";

  const lib = new LuraLibrary("/library"); // 浏览器同源相对路径（自动拼接当前站点 origin）
  const comp = await lib.load("06-buildings-hvac/hvac/electric-eir:ElectricEirChiller");
  const entry = toStudioCatalogEntry(comp);
  const layout = new Project("HvacStudio")
    .addNode({ id: "chiller_1", kind: entry.kind, x: 168, y: 192, params: { cop_nom: 5.8 } })
    .toLayoutJson({ [entry.kind]: entry });
  console.log(layout);
</script>
```

> **跨语言参数顺序提示**：`Lura.ts` 与 `Lura.m` 采用 `param(name, value, ...)` / `var(name, init, ...)`（**名在前、值在后**），而 `pylura` / `Lura.jl` 采用 `(value, name)`（**值在前、名在后**）；`Lura.ts` 的 `Project` 专职于与前端框架解耦的 3NF 画布布局管理，完整物理流图多组件编译请使用 `pylura.Project` 或标准库 `.esml` 真源。
> **环境变量边界**：`ESML_SERVER_URL` 严格仅用于远端 `/v1/jobs` 求解，绝不用于运行库或标准组件库下载；错误码统一遵循 `[LURA-LIB-001]` ~ `[LURA-LIB-005]`。

## 可运行示例（Node.js 24 与浏览器）

详见 [`examples/README.md`](./examples/README.md) 与 13 层语法对照 [`examples/esml_spec/README.md`](./examples/esml_spec/README.md)：

```bash
# 1. Node.js 24：建模、规范 XML 导出与 /v1/jobs 远端求解闭环（离线可跑）
node examples/01_node_model_xml_and_remote.ts

# 2. Node.js 24：标准组件库加载、Studio 适配与 3NF 布局 JSON 转换（可选挂载 ESML_LIBRARY_PATH）
node examples/02_node_library_and_3nf.ts
ESML_LIBRARY_PATH=/path/to/esml-libraries node examples/02_node_library_and_3nf.ts

# 3. 浏览器零构建原生 ESM 交互工作台（含自检模式）
node examples/03_browser_preview_server.mjs --check
node examples/03_browser_preview_server.mjs
```

## 构建、测试与发包校验

```bash
# 构建浏览器 / Node 原生 ESM 单文件 dist/lura.js 与零依赖类型声明 dist/lura.d.ts
npm run build

# 运行单元测试
npm test

# 演练 @ai4energy/lura npm 发行包白名单打包
npm pack --dry-run

# 可选：指向社区标准库目录以启用真实标准库联调测试
ESML_LIBRARY_PATH=/path/to/esml-libraries npm test
```

## 开源许可与维护
- 本仓库源代码采用 **Apache-2.0** 协议开源（见 [LICENSE](./LICENSE) 与 [NOTICE](./NOTICE)）。
- 预编译社区求解运行库（版本-日期标签，如 `libesml-3.0.1-20270102-linux-x86_64.so` / `esml-3.0.1-20270102-windows-x86_64.dll`，Linux SHA-256：`eb6ede4dd6d21df8b22d2b5949350545e5544bca2556f7b3bffb8f356749b3a3`，Windows SHA-256：`2d7c17ab5c12375e679b8f7dde8be2ef0a948c7d123153fe5794e27d84758151`）与远端旗舰求解内核不在 Apache-2.0 授权范围内，详见 [RUNTIME_LICENSE.md](./RUNTIME_LICENSE.md)。
- 维护团队：Ai4Energy · 数智能源研究组（西安交通大学 绿色氢电全国重点实验室 / 新能源科学技术与工程学院）
