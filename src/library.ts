/**
 * Ai4Energy ESML v3.0.1 标准组件库浏览器/Node 统一加载器与 Studio 适配层（Lura.ts/src/library.ts）。
 *
 * - 浏览器环境仅接受自托管 HTTP 基地址（默认 `/library`，零外链 CDN）；
 * - 求解执行统一路由至远端 `/v1/jobs` 服务（支持 `check` 与 `run` 模式，以及 `.esmlx` 远端转发）；
 * - {@link toStudioCatalogEntry} 将 `catalog.json` + `visual-3nf.json`（v2）+ `visual-vocab.v2.json`
 *   无损转换为 ESML Studio Web 兼容的组件目录条目，统一键名并消除 `badge_slots` / `default_size` / `ports.name` 冲突。
 *
 * 维护团队：Ai4Energy · 数智能源研究组（西安交通大学 绿色氢电全国重点实验室 / 新能源科学技术与工程学院）
 */

import {
  LuraLibraryError,
  executeRemoteJobPayload,
  normalizeSolveResult,
  resolveEsmlHost,
} from "./index.ts";
import type {
  CatalogParamDef,
  CatalogPortDef,
  EsmlxExportOptions,
  LuraLibErrorCode,
  SolveResult,
  VisualSizeDef,
} from "./index.ts";

export { LuraLibraryError } from "./index.ts";
export type { LuraLibErrorCode } from "./index.ts";

/**
 * 使用标准 Web Crypto API 计算 UTF-8 文本或字节流的 SHA-256 十六进制摘要并比对期望指纹。
 *
 * 零外部依赖，在 Node.js >= 22.6 与现代浏览器中均可原生运行；不匹配时抛出 `[LURA-LIB-004]`。
 *
 * @param content - 待校验的字符串或字节数组。
 * @param expectedSha256 - 期望的 64 位小写十六进制 SHA-256 摘要。
 * @param label - 资源说明（用于中文诊断提示）。
 * @returns 实际计算得到的 64 位小写十六进制 SHA-256 摘要。
 * @throws 校验失败时抛出携带 `LURA-LIB-004` 的 {@link LuraLibraryError}。
 */
export async function verifySha256(
  content: string | Uint8Array,
  expectedSha256: string,
  label = "标准库资源",
): Promise<string> {
  const expected = String(expectedSha256 ?? "").trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(expected)) {
    throw new LuraLibraryError(
      "LURA-LIB-004",
      `${label} 的期望 SHA-256 格式无效（须为 64 位十六进制摘要）：${expectedSha256}`,
      { expected: expectedSha256, label },
    );
  }
  const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new LuraLibraryError(
      "LURA-LIB-004",
      `当前运行环境缺少 Web Crypto SHA-256 能力，无法校验 ${label} 完整性。`,
      { label },
    );
  }
  const digestBuf = await subtle.digest("SHA-256", bytes as BufferSource);
  const actual = Array.from(new Uint8Array(digestBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (actual !== expected) {
    throw new LuraLibraryError(
      "LURA-LIB-004",
      `${label} 的 SHA-256 校验和不符：期望 ${expected}，实际 ${actual}。请重新拉取官方标准库并核验完整性。`,
      { expected, actual, label },
    );
  }
  return actual;
}

/**
 * {@link LuraLibrary.load} 的可选加载选项。
 */
export interface LibraryLoadOptions {
  /** 是否在 `catalog.json` 提供 `sha256_esml` / `sha256_xml` 时自动执行 SHA-256 校验（默认 `true`）。 */
  verifyChecksum?: boolean;
}

/**
 * 标准库组件清单中的求解任务摘要引用。
 */
export interface LibraryTaskRef {
  /** ESML 源码中的任务名（如 `"verify_steady"`、`"verify_sim"`）。 */
  name: string;
  /** 任务类型（`"steady"` / `"simulate"` / `"optimize"` 或扩展类型）。 */
  kind: "steady" | "simulate" | "optimize" | string;
}

/**
 * `catalog.json` 中的单个组件摘要记录（检索时会自动补全 3NF 视觉中的中文展示字段）。
 */
export interface CatalogComponentSummary {
  /** 全局唯一组件标识（格式 `<domain>/<subpath>:<ModelName>`）。 */
  component_id: string;
  /** 所属标准库顶级域目录名（如 `"06-buildings-hvac"`、`"00-core"`）。 */
  domain: string;
  /** 所属学科分类（如 `"hvac"`、`"energy"`、`"electric"`、`"chemical"`）。 */
  discipline: string;
  /** 发布层级（`"community"` 为开源社区组件，`"pro"` 为专业/商业扩展组件）。 */
  tier: "community" | "pro" | string;
  /** ESML 源码中的主模型名称。 */
  model_name: string;
  /** 相对标准库根目录的 `.esml` 真源文件路径。 */
  esml_path: string;
  /** 相对标准库根目录的 `.esml.xml` 规范 XML 文件路径（可选）。 */
  xml_path?: string;
  /** 组件工程机理与适用范围说明。 */
  description?: string;
  /** 工程免责声明（无特殊声明时为 `null`）。 */
  disclaimer?: string | null;
  /** 该组件预置的验证/运行任务清单。 */
  tasks: LibraryTaskRef[];
  /** 模型变量总数（统计信息，可选）。 */
  variables?: number;
  /** 优化决策变量数（可选）。 */
  decisions?: number;
  /** 涉及的工质列表（如 `["water"]`）。 */
  fluids?: string[];
  /** 推荐执行档位（如 `"community_local"`）。 */
  execution_profile?: string;
  /** ESML 源码解析得到的参数默认值映射表。 */
  param_defaults?: Record<string, number>;
  /** `.esml` 文件的 SHA-256 摘要。 */
  sha256_esml?: string;
  /** `.esml.xml` 文件的 SHA-256 摘要。 */
  sha256_xml?: string;
  /** 来自 `visual-3nf.json` 的中文显示名（检索时自动补齐）。 */
  display_name?: string;
  /** 来自 `visual-3nf.json` 的简短描述（检索时自动补齐）。 */
  short_desc?: string;
  /** 工程位号前缀（如 `"CH"`、`"BLD"`，检索时自动补齐）。 */
  tag_prefix?: string;
  /** 图元图标键名（如 `"CoolingCoil"`，检索时自动补齐）。 */
  icon_key?: string;
}

/**
 * 标准库 `catalog.json` 中的组件与任务汇总计数。
 */
export interface LibraryCatalogCounts {
  /** 标准库组件总数。 */
  total: number;
  /** 开源社区级组件数量。 */
  community: number;
  /** 专业/商业级组件数量（可选）。 */
  pro?: number;
  /** 预置求解任务总数（可选）。 */
  tasks?: number;
}

/**
 * 标准库根目录 `catalog.json` 索引文档结构。
 */
export interface LibraryCatalogData {
  /** 索引架构标识（如 `"esml.library-catalog/v1"`）。 */
  schema: string;
  /** 对应的 ESML 语言规范版本（如 `"3.0.1"`）。 */
  esml_version: string;
  /** 配套社区运行库二进制的 SHA-256 指纹（可选）。 */
  runtime_sha256?: string;
  /** 组件与任务数量统计（可选）。 */
  counts?: LibraryCatalogCounts;
  /** 全部组件摘要列表。 */
  components: CatalogComponentSummary[];
}

/** 3NF v2 端口物理耦合类别。 */
export type Visual3nfPortKind = "acausal" | "signal_in" | "signal_out";

/** 3NF v2 端口在图元外框的附着方位。 */
export type Visual3nfPortSide = "left" | "right" | "top" | "bottom";

/** 3NF v2 端口工质或信号方向。 */
export type Visual3nfPortDir = "in" | "out" | "bidir";

/**
 * `visual-3nf.json`（v2）中的单个组件端口绑定定义。
 */
export interface Visual3nfPortV2 {
  /** 组件内唯一端口标识。 */
  id: string;
  /** 中文端口标签（适配至 Studio 后同步映射到 `ports[].name`）。 */
  label: string;
  /** 端口耦合类别（非因果物理端口或输入/输出信号端口）。 */
  kind: Visual3nfPortKind;
  /** 对应 ESML 源码中的端口/变量引用路径。 */
  esml_ref: string;
  /** 可选 ESML 端口类型名。 */
  port_type?: string;
  /** 原始标准库工质词汇键（对应 `visual-vocab.v2.json` 中的 `media`）。 */
  medium: string;
  /** 端口所在的图元外框边。 */
  side: Visual3nfPortSide;
  /** 沿所在边方向的归一化偏移比例（`0.0` ~ `1.0`）。 */
  offset: number;
  /** 端口流向或信号方向。 */
  dir: Visual3nfPortDir;
}

/** 3NF v2 指标徽章槽位类型。 */
export type Visual3nfBadgeSlot = "primary" | "secondary" | "kpi" | "alarm";

/**
 * 3NF v2 徽章越限告警触发条件。
 */
export interface Visual3nfAlarmV2 {
  /** 比较运算符（如 `">"`, `">="`, `"<"`, `"<="`）。 */
  op: string;
  /** 触发告警的阈值。 */
  threshold: number;
}

/**
 * `visual-3nf.json`（v2）中的画布运行指标/告警徽章绑定定义。
 */
export interface Visual3nfBadgeV2 {
  /** 徽章槽位类别（主指标、次指标、KPI 或告警）。 */
  slot: Visual3nfBadgeSlot;
  /** 对应 ESML 观测量或变量引用名。 */
  esml_ref: string;
  /** 徽章中文名称。 */
  label: string;
  /** 物理规范单位。 */
  unit: string;
  /** 可选界面展示单位。 */
  display_unit?: string;
  /** 数值格式化模板（如 `".3f"`、`".1f"`）。 */
  format: string;
  /** 可选告警判定条件。 */
  alarm?: Visual3nfAlarmV2;
}

/**
 * `visual-3nf.json`（v2）中的可编辑参数控件绑定定义。
 */
export interface Visual3nfParamV2 {
  /** 对应 ESML 模型参数名。 */
  esml_ref: string;
  /** 参数完整中文标签。 */
  label: string;
  /** 紧凑界面展示的短标签。 */
  short_label: string;
  /** 物理规范单位（无量纲时为 `"1"` 或 `""`）。 */
  unit: string;
  /** 可选界面展示单位。 */
  display_unit?: string;
  /** 允许调节下限。 */
  min: number;
  /** 允许调节上限。 */
  max: number;
  /** 调节步长。 */
  step: number;
  /** 工程取值提示说明。 */
  hint: string;
  /** 取值依据或标准出处（可选）。 */
  basis?: string;
  /** 加载组件时由 `catalog.json` 合并注入的默认数值（可选）。 */
  default?: number;
}

/**
 * `visual-3nf.json`（v2）中单个组件的完整 3NF 视觉绑定记录。
 */
export interface Visual3nfBindingV2 {
  /** 关联的组件唯一标识（外键指向 `catalog.json`）。 */
  component_id: string;
  /** 组件中文展示名称。 */
  display_name: string;
  /** 组件简短副标题。 */
  short_desc: string;
  /** 工程位号前缀（如 `"CH"`、`"HX"`）。 */
  tag_prefix?: string;
  /** 图标键名。 */
  icon_key: string;
  /** 画布默认图元尺寸（像素）。 */
  default_size: VisualSizeDef;
  /** 是否支持端口级无损组合拼装（`false` 表示整机/基准验证单元）。 */
  composable?: boolean;
  /** 端口视觉绑定列表。 */
  ports: Visual3nfPortV2[];
  /** 运行指标与告警徽章列表。 */
  badges: Visual3nfBadgeV2[];
  /** 参数控件元数据列表。 */
  params: Visual3nfParamV2[];
}

/**
 * 各标准库域目录下 `<domain>/visual-3nf.json`（v2）文件结构。
 */
export interface Visual3nfFileV2 {
  /** 架构标识（如 `"ai4e-visual-3nf/v2"`）。 */
  schema: string;
  /** 所属标准库域名称。 */
  domain: string;
  /** ESML 版本号。 */
  esml_version: string;
  /** 推荐画布网格步距（像素，典型值 `24`）。 */
  grid_px: number;
  /** 推荐端口吸附步距（像素，典型值 `12`）。 */
  port_snap_px: number;
  /** 该域下全部组件的视觉绑定集合。 */
  bindings: Visual3nfBindingV2[];
}

/** `visual-vocab.v2.json` 中的单个工质词条。 */
export interface VisualVocabMediaEntry {
  /** 工质中文名。 */
  label: string;
  /** 管线主题色（HEX）。 */
  color: string;
  /** 映射至 ESML Studio 画布的工质大类键。 */
  studio_medium?: string;
  /** 同义别名列表。 */
  aliases?: string[];
}

/** `visual-vocab.v2.json` 中的单个学科词条。 */
export interface VisualVocabDisciplineEntry {
  /** 学科完整中文名。 */
  label: string;
  /** 学科简称。 */
  short: string;
  /** 映射至 ESML Studio 组件面板的分类键。 */
  studio_category?: string;
  /** 同义别名列表。 */
  aliases?: string[];
}

/** `visual-vocab.v2.json` 中的单个图标词条。 */
export interface VisualVocabIconEntry {
  /** 图标中文含义。 */
  label: string;
  /** 图标来源标准（可选）。 */
  source?: string;
  /** 2.5D 符号资源名（可选）。 */
  symbol_25d?: string | null;
}

/** `visual-vocab.v2.json` 中的展示单位换算条目（`display = raw * scale + offset`）。 */
export interface VisualVocabDisplayUnitEntry {
  /** 线性比例因子。 */
  scale: number;
  /** 零点偏移量（如 K 与 degC 换算）。 */
  offset: number;
  /** 展示单位文本标签。 */
  label: string;
}

/**
 * 标准库共享受控视觉词汇表 `schemas/visual-vocab.v2.json` 结构。
 */
export interface VisualVocabV2 {
  /** 词汇表架构标识（如 `"ai4e-visual-vocab/v2"`）。 */
  schema: string;
  /** ESML 版本号。 */
  esml_version: string;
  /** 默认画布网格步距（像素）。 */
  grid_px?: number;
  /** 默认端口吸附步距（像素）。 */
  port_snap_px?: number;
  /** 工质受控词汇表。 */
  media: Record<string, VisualVocabMediaEntry>;
  /** 学科分类受控词汇表。 */
  disciplines: Record<string, VisualVocabDisciplineEntry>;
  /** 图元图标键受控词汇表。 */
  icon_keys: Record<string, VisualVocabIconEntry>;
  /** 物理单位到工程展示单位的线性换算表（可选）。 */
  display_units?: Record<string, Record<string, VisualVocabDisplayUnitEntry>>;
}

/**
 * 通过 {@link LuraLibrary.load} 加载完成的完整标准库组件对象。
 *
 * 同时承载纯物理 ESML/XML 源码与 3NF v2 视觉绑定元数据，可直接用于 {@link toStudioCatalogEntry}
 * 与 {@link runJob}。
 */
export interface LibraryComponent {
  /** 组件全局唯一标识。 */
  component_id: string;
  /** 所属标准库域。 */
  domain: string;
  /** 所属学科。 */
  discipline: string;
  /** 层级（`"community"` 或 `"pro"`）。 */
  tier: string;
  /** ESML 模型名。 */
  model_name: string;
  /** 相对库根目录的 `.esml` 路径。 */
  esml_path: string;
  /** 相对库根目录的 `.esml.xml` 路径（可选）。 */
  xml_path?: string;
  /** ESML-T 纯物理源码全文。 */
  esml: string;
  /** 规范 ESML v3.0.1 XML 全文（若未提供 XML 文件则为空字符串）。 */
  xml: string;
  /** 该组件对应的 3NF v2 视觉绑定（未配置时为 `null`）。 */
  visual: Visual3nfBindingV2 | null;
  /** 关联的视觉受控词汇表（可选）。 */
  vocab?: VisualVocabV2 | null;
  /** 合并参数默认值后的 3NF 参数控件清单。 */
  params: Visual3nfParamV2[];
  /** 参数默认值键值表。 */
  param_defaults: Record<string, number>;
  /** 组件预置求解任务清单。 */
  tasks: LibraryTaskRef[];
  /** 模型变量数（可选）。 */
  variables?: number;
  /** 决策变量数（可选）。 */
  decisions?: number;
  /** 使用的工质列表。 */
  fluids: string[];
  /** 推荐执行档位（可选）。 */
  execution_profile?: string;
  /** 组件工程机理说明（可选）。 */
  description?: string;
  /** 免责声明（可选）。 */
  disclaimer?: string | null;
  /** 是否为 `.esmlx` 商业加密模型包。 */
  isEncrypted?: boolean;
  /** 加密模型包的 Base64 载荷（仅 `isEncrypted === true` 时使用）。 */
  esmlxBase64?: string;
  /** 返回组件纯物理 ESML-T 源码。 */
  toEsml(): string;
  /** 返回组件规范 ESML v3.0.1 XML 文本。 */
  toXml(): string;
  /** `.esmlx` 加密封装占位守卫（开源前端调用时抛出 `[LURA-LIB-003]`）。 */
  toEsmlx(_opts?: EsmlxExportOptions): never;
  /** 便捷执行远端求解（等价于 `runJob(comp, { ...opts, mode: "run" })`，与 `pylura` 的 `comp.run()` 对齐）。 */
  run(opts?: Omit<RunJobOptions, "mode">): Promise<SolveResult>;
  /** 便捷执行远端预检（等价于 `runJob(comp, { ...opts, mode: "check" })`，与 `pylura` 的 `comp.check()` 对齐）。 */
  check(opts?: Omit<RunJobOptions, "mode">): Promise<SolveResult>;
}

/**
 * {@link StudioCatalogEntry} 中的单条端口定义（已同步 `name === label` 并映射 Studio 工质）。
 */
export interface StudioCatalogPort extends CatalogPortDef {
  /** 端口中文标签（与 `name` 保持一致）。 */
  label: string;
  /** 原始 3NF 端口耦合类别。 */
  kind: string;
  /** 对应 ESML 源码引用名。 */
  esml_ref: string;
  /** 沿图元外框边的归一化位置偏移。 */
  offset: number;
  /** 映射前的标准库原始工质键。 */
  raw_medium: string;
}

/**
 * {@link StudioCatalogEntry} 中的单条默认参数定义。
 */
export interface StudioCatalogParam extends CatalogParamDef {
  /** 工程取值提示。 */
  hint?: string;
  /** 参数来源依据。 */
  basis?: string;
  /** 对应 ESML 参数符号名。 */
  esml_ref?: string;
}

/**
 * 经 {@link toStudioCatalogEntry} 适配后供 ESML Studio Web / {@link Project} 直接消费的标准组件目录条目。
 *
 * 与 {@link CatalogEntryLike} 完全类型兼容，可直接组成 `Record<string, StudioCatalogEntry>`
 * 传入 `project.connect(..., catalog)` 与 `project.toLayoutJson(catalog)`。
 */
export interface StudioCatalogEntry {
  /** 组件种类键（与 `component_id` 一致）。 */
  kind: string;
  /** 组件全局唯一标识。 */
  component_id: string;
  /** 面板显示名称（优先采用 3NF 中文 `display_name`）。 */
  name: string;
  /** 检索别名数组（覆盖模型名、ID、域、学科与简短描述）。 */
  aliases: string[];
  /** 映射后的 Studio 组件面板分类键（如 `"heatpump"`、`"power"`、`"grid"`）。 */
  category: string;
  /** 原始标准库学科名。 */
  discipline: string;
  /** 映射后的主工质键。 */
  medium: string;
  /** 映射前的原始主工质键。 */
  raw_medium: string;
  /** 工程位号默认前缀（如 `"CH"`、`"LIB"`）。 */
  tagPrefix: string;
  /** 规范标准版本标记（固定为 `"ESML v3.0.1"`）。 */
  isoCode: string;
  /** 面板简短副标题。 */
  shortDesc: string;
  /** 完整工程说明文本。 */
  desc: string;
  /** 免责声明（无则为 `null`）。 */
  disclaimer: string | null;
  /** 真源路径溯源说明文本。 */
  formula: string;
  /** 图标键名。 */
  icon_key: string;
  /** 图元默认宽高（像素）。 */
  default_size: VisualSizeDef;
  /** 是否支持端口级组合拼装。 */
  composable: boolean;
  /** 适配后的端口定义列表。 */
  ports: StudioCatalogPort[];
  /** 3NF 指标与告警徽章列表。 */
  badges: Visual3nfBadgeV2[];
  /** 卡片布局顺序（默认 `["header", "metrics"]`）。 */
  badge_layout: string[];
  /** 按参数键索引的默认参数元数据表。 */
  defaultParams: Record<string, StudioCatalogParam>;
  /** 可执行的预置任务列表。 */
  tasks: LibraryTaskRef[];
  /** 发布层级（`"community"` / `"pro"`）。 */
  tier: string;
  /** 所属标准库域。 */
  domain: string;
  /** `.esml` 真源相对路径。 */
  esml_path: string;
  /** `.esml.xml` 相对路径（可选）。 */
  xml_path?: string;
  /** ESML-T 源码全文。 */
  esml?: string;
  /** ESML XML 全文。 */
  xml?: string;
  /** 条目来源标识，固定为 `"library"`。 */
  source: "library";
}

/**
 * {@link LuraLibrary.search} 的结构化过滤条件。
 */
export interface LibrarySearchFilter {
  /** 按学科过滤（大小写不敏感，如 `"hvac"`、`"energy"`）。 */
  discipline?: string;
  /** 按发布层级过滤（如 `"community"`、`"pro"`）。 */
  tier?: string;
  /** 按标准库域目录名过滤（如 `"06-buildings-hvac"`）。 */
  domain?: string;
}

/**
 * {@link runJob} 的执行后端策略。
 *
 * - `"auto"` / `"remote"`：路由至远端 `/v1/jobs` 求解服务；
 * - `"local"`：在浏览器 / Lura.ts 中显式拒绝并抛出 `[LURA-LIB-002]`（加密组件抛出 `[LURA-LIB-003]`）。
 */
export type RunJobBackend = "auto" | "remote" | "local";

/**
 * {@link runJob} 的任务执行模式：`"run"` 为完整求解，`"check"` 为语法/类型/量纲校验。
 */
export type RunJobMode = "run" | "check";

/**
 * {@link runJob} 执行标准库组件任务时的配置项。
 */
export interface RunJobOptions {
  /** 要执行的任务名；省略时默认取组件 `tasks[0].name`。 */
  task?: string;
  /** 远端 ESML 求解服务基地址（与 `host` 等价，优先于 `host` 与 `ESML_SERVER_URL`）。 */
  server?: string;
  /** 远端 ESML 求解服务基地址（别名）。 */
  host?: string;
  /** 访问令牌；省略时回退读取环境变量 `ESML_API_KEY`。 */
  apiKey?: string;
  /** 请求超时时间（毫秒）。 */
  timeoutMs?: number;
  /** 外部取消信号。 */
  signal?: AbortSignal;
  /** 执行后端策略，默认 `"auto"`。 */
  backend?: RunJobBackend;
  /** 执行模式（`"run"` 求解或 `"check"` 校验），默认 `"run"`。 */
  mode?: RunJobMode;
  /** 可选自定义 `fetch` 实现（常用于 Node 离线测试或本地代理）。 */
  fetchFn?: typeof fetch;
}

/**
 * {@link LuraLibrary} 构造函数可选配置。
 */
export interface LuraLibraryOptions {
  /**
   * 自定义 `fetch` 实现。
   * 浏览器环境默认使用 `globalThis.fetch`；Node 24 离线环境可注入本地文件系统适配器读取 `ESML_LIBRARY_PATH`。
   */
  fetchFn?: typeof fetch;
}

const FALLBACK_STUDIO_MEDIUM: Record<string, string> = {
  water: "water",
  steam: "water",
  slurry: "water",
  co2: "co2",
  sco2: "co2",
  refrigerant: "co2",
  electric: "electric",
  h2: "chemical",
  oil: "chemical",
  process: "chemical",
  chemical: "chemical",
  liquid: "chemical",
  broth: "bio",
  bio: "bio",
  air: "process",
  flue_gas: "process",
  natural_gas: "process",
  gas: "process",
  thermal: "process",
  signal: "process",
  control: "process",
};

const FALLBACK_STUDIO_CATEGORY: Record<string, string> = {
  energy: "power",
  power: "power",
  electric: "grid",
  grid: "grid",
  chemical: "chemical",
  reactors: "chemical",
  biopharma: "biopharma",
  water: "water",
  wastewater: "water",
  hvac: "heatpump",
  heatpump: "heatpump",
  core: "power",
};

/**
 * 将标准库原始工质词汇键映射为 ESML Studio 画布标准工质分类。
 *
 * 优先查 `visual-vocab.v2.json`（含 `aliases` 匹配），未命中时回退至内置映射表，最终默认 `"process"`。
 *
 * @param rawMedium - 标准库原始工质名（如 `"steam"`、`"sco2"`、`"broth"`）。
 * @param vocab - 可选受控视觉词汇表。
 * @returns Studio 画布工质键（如 `"water"`、`"co2"`、`"electric"`、`"chemical"`、`"bio"`、`"process"`）。
 */
export function mapMediumToStudio(rawMedium: string, vocab?: VisualVocabV2 | null): string {
  const key = String(rawMedium || "process").trim().toLowerCase();
  const entry = vocab?.media?.[key];
  if (entry?.studio_medium) return entry.studio_medium;
  if (vocab?.media) {
    for (const val of Object.values(vocab.media)) {
      if (Array.isArray(val.aliases) && val.aliases.includes(key) && val.studio_medium) {
        return val.studio_medium;
      }
    }
  }
  return FALLBACK_STUDIO_MEDIUM[key] ?? "process";
}

/**
 * 将标准库学科分类映射为 ESML Studio 组件面板分类键。
 *
 * 优先查 `visual-vocab.v2.json`（含 `aliases` 匹配），未命中时回退至内置映射表，最终默认 `"power"`。
 *
 * @param discipline - 标准库学科名（如 `"hvac"`、`"electric"`、`"chemical"`）。
 * @param vocab - 可选受控视觉词汇表。
 * @returns Studio 面板分类键（如 `"heatpump"`、`"grid"`、`"power"`）。
 */
export function mapDisciplineToStudioCategory(discipline: string, vocab?: VisualVocabV2 | null): string {
  const key = String(discipline || "core").trim().toLowerCase();
  const entry = vocab?.disciplines?.[key];
  if (entry?.studio_category) return entry.studio_category;
  if (vocab?.disciplines) {
    for (const val of Object.values(vocab.disciplines)) {
      if (Array.isArray(val.aliases) && val.aliases.includes(key) && val.studio_category) {
        return val.studio_category;
      }
    }
  }
  return FALLBACK_STUDIO_CATEGORY[key] ?? "power";
}

/**
 * 将已加载的 {@link LibraryComponent} 无损转换为 ESML Studio / {@link Project} 可直接使用的目录条目。
 *
 * 自动完成：
 * - 学科 -> Studio 分类与端口工质 -> Studio 工质映射；
 * - 端口中文标签统一写入 `ports[].name` 与 `ports[].label`；
 * - `catalog.json` 参数默认值与 `visual-3nf.json` 范围元数据合并为 `defaultParams`；
 * - 规范化 `default_size`、`badges` 与 `badge_layout`。
 *
 * @param comp - 由 {@link LuraLibrary.load} 返回的标准库组件对象。
 * @param vocabOverride - 可选覆写视觉词汇表；省略时自动使用 `comp.vocab`。
 * @returns 适配完成的 {@link StudioCatalogEntry}。
 */
export function toStudioCatalogEntry(
  comp: LibraryComponent,
  vocabOverride?: VisualVocabV2 | null,
): StudioCatalogEntry {
  const vocab = vocabOverride ?? comp.vocab ?? null;
  const vis = comp.visual;
  const category = mapDisciplineToStudioCategory(comp.discipline, vocab);
  const rawPorts = vis?.ports ?? [];

  // 主介质优先取第一个非 signal 端口，否则取第一个端口，最后回退 process
  const primaryPort = rawPorts.find((p) => p.medium !== "signal") ?? rawPorts[0];
  const rawMedium = primaryPort?.medium || (comp.discipline === "electric" ? "electric" : "process");
  const studioMedium = mapMediumToStudio(rawMedium, vocab);

  const ports: StudioCatalogPort[] = rawPorts.map((p) => ({
    id: p.id,
    name: p.label,
    label: p.label,
    kind: p.kind,
    esml_ref: p.esml_ref,
    dir: p.dir,
    side: p.side,
    offset: p.offset,
    medium: mapMediumToStudio(p.medium, vocab),
    raw_medium: p.medium,
  }));

  const defaultParams: Record<string, StudioCatalogParam> = {};
  const pDefaults = comp.param_defaults || {};
  const visParams = (comp.params && comp.params.length > 0 ? comp.params : vis?.params) ?? [];
  for (const pr of visParams) {
    const ref = pr.esml_ref;
    const rawVal = typeof pr.default === "number" ? pr.default : pDefaults[ref];
    const value = typeof rawVal === "number" && Number.isFinite(rawVal) ? rawVal : pr.min;
    const displayUnit = pr.display_unit ?? (pr.unit === "1" ? "" : pr.unit || "");
    defaultParams[ref] = {
      label: pr.label,
      shortLabel: pr.short_label,
      hint: pr.hint,
      basis: pr.basis,
      esml_ref: ref,
      value,
      unit: pr.unit === "1" ? "" : pr.unit || "",
      displayUnit,
      min: pr.min,
      max: pr.max,
      step: pr.step,
    };
  }

  const displayName = vis?.display_name || comp.model_name;
  const shortDesc = vis?.short_desc || comp.model_name.slice(0, 14);
  const iconKey = vis?.icon_key || "Vessel";
  const defaultSize = vis?.default_size
    ? { width: vis.default_size.width, height: vis.default_size.height }
    : { width: 96, height: 72 };

  return {
    kind: comp.component_id,
    component_id: comp.component_id,
    name: displayName,
    aliases: [comp.model_name, comp.component_id, comp.domain, comp.discipline, shortDesc],
    category,
    discipline: comp.discipline,
    medium: studioMedium,
    raw_medium: rawMedium,
    tagPrefix: vis?.tag_prefix || "LIB",
    isoCode: "ESML v3.0.1",
    shortDesc,
    desc: comp.description || displayName,
    disclaimer: comp.disclaimer ?? null,
    formula: `ESML v3.0.1 真源：${comp.esml_path}`,
    icon_key: iconKey,
    default_size: defaultSize,
    composable: Boolean(vis?.composable),
    ports,
    badges: (vis?.badges ?? []).map((b) => ({ ...b })),
    badge_layout: ["header", "metrics"],
    defaultParams,
    tasks: (comp.tasks ?? []).map((t) => ({ ...t })),
    tier: comp.tier,
    domain: comp.domain,
    esml_path: comp.esml_path,
    xml_path: comp.xml_path,
    esml: comp.esml,
    xml: comp.xml,
    source: "library",
  };
}

/**
 * 将标准库组件提交至远端 ESML `/v1/jobs` 服务执行语法校验（`mode="check"`）或数值求解（`mode="run"`）。
 *
 * - 拒绝 `backend="local"`（明文组件抛 `LURA-LIB-002`，加密组件抛 `LURA-LIB-003`）；
 * - 未配置 `server` / `host` / `ESML_SERVER_URL` 时抛 `LURA-LIB-005`；
 * - 支持加密 `.esmlx` 模型包直发商业/旗舰远端求解服务。
 *
 * @param comp - 已加载的标准库组件。
 * @param opts - 任务名、远端地址、密钥、模式与自定义 `fetchFn` 等选项。
 * @returns 归一化求解或校验结果 {@link SolveResult}。
 * @throws 当后端受限、缺少服务地址或远端返回错误时抛出 {@link LuraLibraryError}。
 */
export async function runJob(
  comp: LibraryComponent,
  opts: RunJobOptions = {},
): Promise<SolveResult> {
  const backend = opts.backend ?? "auto";
  const mode = opts.mode ?? "run";

  if (comp.isEncrypted && backend === "local") {
    throw new LuraLibraryError(
      "LURA-LIB-003",
      `组件 ${comp.component_id} 为加密模型包（.esmlx），需商业求解内核在内存中解密直算，不支持本地执行。`,
    );
  }
  if (backend === "local") {
    throw new LuraLibraryError(
      "LURA-LIB-002",
      "浏览器与 Lura.ts 环境不内置本地原生求解器，无法执行 backend=\"local\"；请配置 ESML_SERVER_URL 改用远端求解服务，或联系 Ai4Energy（mingtao@xjtu.edu.cn）。",
    );
  }

  let base: string;
  try {
    base = resolveEsmlHost(opts.server ?? opts.host);
  } catch {
    throw new LuraLibraryError(
      "LURA-LIB-005",
      "未配置远端 ESML 求解服务地址：请传入 server/host 或设置环境变量 ESML_SERVER_URL 与 ESML_API_KEY。",
    );
  }

  const envObj = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const apiKey = String(opts.apiKey ?? envObj?.ESML_API_KEY ?? "").trim();
  const fetchImpl = opts.fetchFn ?? ((input: string | URL | Request, init?: RequestInit) => globalThis.fetch(input, init));
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
    headers["X-Ai4E-Key"] = apiKey;
  }

  const chosenTask = opts.task ?? comp.tasks?.[0]?.name;
  const filename = comp.esml_path?.split("/").pop() || `${comp.model_name}.esml`;

  if (mode === "check") {
    if (comp.isEncrypted) {
      throw new LuraLibraryError(
        "LURA-LIB-003",
        "加密模型包（.esmlx）不支持客户端明文校验，请直接提交商业求解内核执行。",
      );
    }
    try {
      const resp = await fetchImpl(`${base}/v1/jobs`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "check",
          source_esml: comp.esml,
          filename,
          ...(chosenTask ? { task: chosenTask } : {}),
        }),
        signal: opts.signal,
      });
      if (!resp.ok) {
        const txt = await resp.text().catch(() => "");
        throw new LuraLibraryError("LURA-LIB-005", `远端校验失败 HTTP ${resp.status}: ${txt}`);
      }
      const raw = (await resp.json()) as Record<string, unknown>;
      if (raw.ok === false) {
        throw new LuraLibraryError(
          "LURA-LIB-005",
          `远端校验未通过：${String(raw.error ?? raw.message ?? JSON.stringify(raw))}`,
          { raw },
        );
      }
      return {
        ...normalizeSolveResult({ ...raw, ok: true }, typeof raw.job_id === "string" ? raw.job_id : undefined),
        details: raw,
        raw,
      };
    } catch (err) {
      if (err instanceof LuraLibraryError) throw err;
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      const rawMsg = err instanceof Error ? err.message : String(err);
      throw new LuraLibraryError(
        "LURA-LIB-005",
        `无法连接远端 ESML 校验服务（${base}/v1/jobs）：${rawMsg}。` +
          `请检查 ESML_SERVER_URL（${base}）是否可达、确认已配置 ESML_API_KEY，` +
          `或参考 examples/01_node_model_xml_and_remote.ts 中的本地桥接启动方式。`,
        { cause: err, url: `${base}/v1/jobs` },
      );
    }
  }

  // 统一复用同一套异步提交 -> 轮询（含 completed/done/finished） -> 取结果状态机：
  // 覆盖明文 .esml 与加密 .esmlx，且真实网络路径与 fetchFn 单测路径 100% 一致。
  const payload: Record<string, unknown> = comp.isEncrypted
    ? {
        source_esmlx_b64: comp.esmlxBase64 || "",
        filename: filename.endsWith(".esmlx") ? filename : `${comp.model_name}.esmlx`,
        ...(chosenTask ? { task: chosenTask } : {}),
      }
    : {
        source_esml: comp.esml,
        filename,
        ...(chosenTask ? { task: chosenTask } : {}),
      };

  try {
    return await executeRemoteJobPayload(payload, {
      host: base,
      task: chosenTask,
      apiKey,
      timeoutMs: opts.timeoutMs,
      signal: opts.signal,
      filename,
      fetchFn: opts.fetchFn,
    });
  } catch (err) {
    if (err instanceof LuraLibraryError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    const errCode =
      err && typeof err === "object" && "code" in err ? (err as { code?: unknown }).code : undefined;
    throw new LuraLibraryError(
      "LURA-LIB-005",
      err instanceof Error ? err.message : String(err),
      {
        cause: err,
        ...(errCode !== undefined ? { remoteCode: errCode } : {}),
      },
    );
  }
}

/**
 * 浏览器 / Node 通用 ESML v3.0.1 标准组件库加载器。
 *
 * 从自托管 HTTP 基地址（默认 `"/library"`）或自定义 `fetchFn` 按需加载 `catalog.json`、
 * `schemas/visual-vocab.v2.json`、各域 `visual-3nf.json` 与组件 `.esml` / `.esml.xml` 真源，
 * 并在实例内自动缓存目录索引与视觉词汇，减少重复网络开销。
 */
export class LuraLibrary {
  /** 标准库资源根地址（已去除末尾斜杠，默认 `"/library"`）。 */
  readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private catalogCache: LibraryCatalogData | null = null;
  private vocabCache: VisualVocabV2 | null | undefined = undefined;
  private readonly domainVisualCache = new Map<string, Visual3nfFileV2 | null>();

  /**
   * 创建标准组件库加载器实例。
   *
   * @param baseUrl - 自托管标准库 HTTP 基地址，默认 `"/library"`。
   * @param opts - 可选自定义 `fetchFn` 注入配置。
   */
  constructor(baseUrl = "/library", opts: LuraLibraryOptions = {}) {
    this.baseUrl = String(baseUrl || "/library").replace(/\/+$/, "");
    this.fetchFn = opts.fetchFn ?? ((input, init) => globalThis.fetch(input, init));
  }

  private urlFor(relPath: string): string {
    return `${this.baseUrl}/${String(relPath).replace(/^\/+/, "")}`;
  }

  private async safeFetch(url: string, init?: RequestInit): Promise<Response> {
    try {
      return await this.fetchFn(url, init);
    } catch (err) {
      if (err instanceof LuraLibraryError) throw err;
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      const rawMsg = err instanceof Error ? err.message : String(err);
      const isRelative = !/^https?:\/\//i.test(this.baseUrl);
      if (isRelative) {
        throw new LuraLibraryError(
          "LURA-LIB-001",
          `无法在当前环境请求相对路径标准库资源 ${url}（${rawMsg}）。` +
            `相对路径（如 "/library"）仅适用于浏览器同源工作台；` +
            `在 Node.js 环境中请传入完整 HTTP URL（如 new LuraLibrary("http://127.0.0.1:8080/library")），` +
            `或配合 ESML_LIBRARY_PATH 注入自定义 fetchFn（详见 examples/02_node_library_and_3nf.ts）。`,
          { url, baseUrl: this.baseUrl, cause: err },
        );
      }
      throw new LuraLibraryError(
        "LURA-LIB-001",
        `请求标准库资源失败 ${url}（${rawMsg}）。请确认标准库 HTTP 服务已启动且地址 ${this.baseUrl} 可达。`,
        { url, baseUrl: this.baseUrl, cause: err },
      );
    }
  }

  private async fetchJson<T>(relPath: string): Promise<T> {
    const url = this.urlFor(relPath);
    const resp = await this.safeFetch(url, { headers: { Accept: "application/json" } });
    if (!resp.ok) {
      throw new LuraLibraryError(
        "LURA-LIB-001",
        `无法加载标准库资源 ${url}（HTTP ${resp.status}）。请确认标准库目录已部署至 ${this.baseUrl}。`,
      );
    }
    return (await resp.json()) as T;
  }

  private async fetchText(relPath: string): Promise<string> {
    const url = this.urlFor(relPath);
    const resp = await this.safeFetch(url);
    if (!resp.ok) {
      throw new LuraLibraryError(
        "LURA-LIB-001",
        `无法加载标准库模型文件 ${url}（HTTP ${resp.status}）。`,
      );
    }
    return await resp.text();
  }

  /**
   * 加载并缓存标准库根索引 `catalog.json`（校验基本索引完整性，损坏时抛出 `[LURA-LIB-004]`）。
   *
   * @returns 标准库目录数据 {@link LibraryCatalogData}。
   * @throws 资源缺失或 HTTP 异常时抛出 `[LURA-LIB-001]`，索引结构损坏时抛出 `[LURA-LIB-004]`。
   */
  async loadCatalog(): Promise<LibraryCatalogData> {
    if (!this.catalogCache) {
      const data = await this.fetchJson<LibraryCatalogData>("catalog.json");
      if (!data || typeof data !== "object" || !Array.isArray(data.components)) {
        throw new LuraLibraryError(
          "LURA-LIB-004",
          `标准库索引 ${this.urlFor("catalog.json")} 结构损坏：缺少 components 数组。`,
        );
      }
      this.catalogCache = data;
    }
    return this.catalogCache;
  }

  /**
   * 加载并缓存受控视觉词汇表 `schemas/visual-vocab.v2.json`（若未部署则优雅回退为 `null`）。
   *
   * @returns 视觉词汇表对象或 `null`。
   */
  async loadVocab(): Promise<VisualVocabV2 | null> {
    if (this.vocabCache !== undefined) return this.vocabCache;
    try {
      this.vocabCache = await this.fetchJson<VisualVocabV2>("schemas/visual-vocab.v2.json");
    } catch {
      this.vocabCache = null;
    }
    return this.vocabCache;
  }

  /**
   * 按标准库域加载并缓存 `<domain>/visual-3nf.json`（若该域未配置视觉文件则返回 `null`）。
   *
   * @param domain - 标准库域目录名（如 `"06-buildings-hvac"`）。
   * @returns 域级 3NF v2 视觉绑定文档或 `null`。
   */
  async loadDomainVisual(domain: string): Promise<Visual3nfFileV2 | null> {
    if (this.domainVisualCache.has(domain)) {
      return this.domainVisualCache.get(domain) ?? null;
    }
    try {
      const data = await this.fetchJson<Visual3nfFileV2>(`${domain}/visual-3nf.json`);
      this.domainVisualCache.set(domain, data);
      return data;
    } catch {
      this.domainVisualCache.set(domain, null);
      return null;
    }
  }

  /**
   * 按中英文关键词及学科/层级/域过滤条件检索标准库组件。
   *
   * 会并行预加载涉及域的 `visual-3nf.json`，以支持按中文 `display_name` 与 `short_desc` 全文检索。
   *
   * @param query - 检索关键词（留空则返回过滤条件下的全部组件）。
   * @param filter - 学科、层级或域过滤条件。
   * @returns 补齐中文展示信息后的匹配组件摘要列表。
   */
  async search(query = "", filter: LibrarySearchFilter = {}): Promise<CatalogComponentSummary[]> {
    const catalog = await this.loadCatalog();
    const q = String(query || "").trim().toLowerCase();
    const discF = filter.discipline?.trim().toLowerCase();
    const tierF = filter.tier?.trim().toLowerCase();
    const domF = filter.domain?.trim().toLowerCase();

    // 预加载涉及域的 visual-3nf.json 以支持中文 display_name / short_desc 检索
    const domains = Array.from(new Set(catalog.components.map((c) => c.domain)));
    const visByCid = new Map<string, Visual3nfBindingV2>();
    await Promise.all(
      domains.map(async (d) => {
        const vf = await this.loadDomainVisual(d);
        for (const b of vf?.bindings ?? []) {
          visByCid.set(b.component_id, b);
        }
      }),
    );

    const hits: CatalogComponentSummary[] = [];
    for (const c of catalog.components) {
      if (discF && String(c.discipline || "").toLowerCase() !== discF) continue;
      if (tierF && String(c.tier || "").toLowerCase() !== tierF) continue;
      if (domF && String(c.domain || "").toLowerCase() !== domF) continue;
      const vis = visByCid.get(c.component_id);
      const enriched: CatalogComponentSummary = {
        ...c,
        display_name: vis?.display_name ?? c.display_name ?? c.model_name,
        short_desc: vis?.short_desc ?? c.short_desc ?? "",
        tag_prefix: vis?.tag_prefix ?? c.tag_prefix ?? "",
        icon_key: vis?.icon_key ?? c.icon_key ?? "",
      };
      if (q) {
        const hay = [
          enriched.component_id,
          enriched.model_name,
          enriched.domain,
          enriched.discipline,
          enriched.display_name,
          enriched.short_desc,
          enriched.description,
          enriched.icon_key,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) continue;
      }
      hits.push(enriched);
    }
    return hits;
  }

  /**
   * 按 `component_id` 加载完整标准库组件（并行获取 `.esml`、`.esml.xml`、`visual-3nf.json` 与 `visual-vocab.v2.json`）。
   *
   * 当 `catalog.json` 中记录了 `sha256_esml` / `sha256_xml` 且未关闭 `verifyChecksum` 时，自动执行 SHA-256 校验，
   * 校验不通过时抛出 `[LURA-LIB-004]`。
   *
   * @param componentId - 全局唯一组件标识（如 `"06-buildings-hvac/hvac/electric-eir:ElectricEirChiller"`）。
   * @param opts - 可选完整性校验配置。
   * @returns 完整组件对象 {@link LibraryComponent}（附带 `comp.run()` 与 `comp.check()` 便捷方法）。
   * @throws 组件不存在或核心 `.esml` 源码读取失败时抛出 `[LURA-LIB-001]`，SHA-256 不匹配时抛出 `[LURA-LIB-004]`。
   */
  async load(componentId: string, opts: LibraryLoadOptions = {}): Promise<LibraryComponent> {
    const catalog = await this.loadCatalog();
    const rec = catalog.components.find((c) => c.component_id === componentId);
    if (!rec) {
      throw new LuraLibraryError(
        "LURA-LIB-001",
        `在标准库 ${this.baseUrl} 中未找到组件 "${componentId}"。`,
      );
    }

    const [esml, xml, domainVis, vocab] = await Promise.all([
      this.fetchText(rec.esml_path),
      rec.xml_path ? this.fetchText(rec.xml_path).catch(() => "") : Promise.resolve(""),
      this.loadDomainVisual(rec.domain),
      this.loadVocab(),
    ]);

    if (opts.verifyChecksum !== false) {
      if (rec.sha256_esml) {
        await verifySha256(esml, rec.sha256_esml, rec.esml_path);
      }
      if (xml && rec.sha256_xml) {
        await verifySha256(xml, rec.sha256_xml, rec.xml_path || rec.component_id);
      }
    }

    const visual = domainVis?.bindings?.find((b) => b.component_id === componentId) ?? null;
    const pDefaults = { ...(rec.param_defaults ?? {}) };
    const params: Visual3nfParamV2[] = (visual?.params ?? []).map((pr) => ({
      ...pr,
      ...(typeof pDefaults[pr.esml_ref] === "number" ? { default: pDefaults[pr.esml_ref] } : {}),
    }));

    const comp: LibraryComponent = {
      component_id: rec.component_id,
      domain: rec.domain,
      discipline: rec.discipline,
      tier: rec.tier,
      model_name: rec.model_name,
      esml_path: rec.esml_path,
      xml_path: rec.xml_path,
      esml,
      xml,
      visual,
      vocab,
      params,
      param_defaults: pDefaults,
      tasks: (rec.tasks ?? []).map((t) => ({ ...t })),
      variables: rec.variables,
      decisions: rec.decisions ?? 0,
      fluids: [...(rec.fluids ?? [])],
      execution_profile: rec.execution_profile,
      description: rec.description,
      disclaimer: rec.disclaimer ?? null,
      isEncrypted: false,
      toEsml() {
        return esml;
      },
      toXml() {
        return xml;
      },
      toEsmlx() {
        throw new LuraLibraryError(
          "LURA-LIB-003",
          ".esmlx 加密模型封装与纯内存解密直算仅面向 Ai4Energy 商业版及旗舰求解内核提供。详情请参阅 RUNTIME_LICENSE.md 或联系 mingtao@xjtu.edu.cn。",
        );
      },
      run(runOpts = {}) {
        return runJob(this, { ...runOpts, mode: "run" });
      },
      check(checkOpts = {}) {
        return runJob(this, { ...checkOpts, mode: "check" });
      },
    };
    return comp;
  }
}
