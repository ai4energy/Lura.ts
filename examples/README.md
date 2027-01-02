# Lura.ts 示例总览（Node.js 24 原生直跑 + 浏览器零构建 ESM）

本目录提供面向 **Node.js 24** 与 **现代浏览器原生 ESM** 的全套可运行示例，零第三方构建依赖即可直接验证 ESML v3.0.1 声明式建模、规范 XML 导出、标准组件库加载、Studio 目录适配与 3NF 画布布局 JSON 转换。

## 一、端到端交互示例

| 文件 | 运行环境 | 演示内容 | 运行命令 |
|---|---|---|---|
| `01_node_model_xml_and_remote.ts` | Node.js 24 | 稳态压降建模、Dim8 量纲推导、经济调度优化、规范 ESML-T/XML 导出、`/v1/jobs` 提交-轮询-取结果闭环与 `AbortSignal` 取消区分 | `node examples/01_node_model_xml_and_remote.ts` |
| `02_node_library_and_3nf.ts` | Node.js 24 | `LuraLibrary` 中文检索与组件加载、`toStudioCatalogEntry` 无损适配、`Project` 端口合法性校验与强类型 `Layout3nfJson` 导出、`runJob` 路由与错误码校验 | `node examples/02_node_library_and_3nf.ts` |
| `03_browser_studio_demo.html` + `03_browser_preview_server.mjs` | 浏览器 ESM + Node.js 24 | 零打包直接引用 `dist/lura.js`，在浏览器中交互式生成 ESML/XML、检索同源 `/library` 标准库并导出 3NF 画布布局 JSON | `node examples/03_browser_preview_server.mjs`（自检加 `--check`） |

### 联调真实标准库与远端求解服务
- **挂载真实标准组件库**（可选，未设置时示例 02 与浏览器预览服务会自动使用内置 ESML v3.0.1 / 3NF v2 演示库）：
  ```bash
  ESML_LIBRARY_PATH=/path/to/esml-libraries node examples/02_node_library_and_3nf.ts
  ESML_LIBRARY_PATH=/path/to/esml-libraries node examples/03_browser_preview_server.mjs --check
  ```
- **联调真实远端求解服务**（`ESML_SERVER_URL` 仅用于 `/v1/jobs` 远端求解，不用于下载运行库或标准库）：
  ```bash
  ESML_SERVER_URL=https://solve.ai4energy.cn ESML_API_KEY=<token> \
    node examples/01_node_model_xml_and_remote.ts --live
  ```

## 二、ESML v3.0.1 十三层语法对照示例

详见 [`examples/esml_spec/README.md`](./esml_spec/README.md)，与 `pylura`、`Lura.jl`、`Lura.m` 及官方文档逐层对齐（`01_D_skeleton.ts` ~ `13_X_use_roundtrip.ts`），均可直接使用 `node examples/esml_spec/<文件>.ts` 运行。

---
维护团队：Ai4Energy · 数智能源研究组（西安交通大学 绿色氢电全国重点实验室 / 新能源科学技术与工程学院）
