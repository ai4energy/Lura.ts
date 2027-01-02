/**
 * Lura.ts — ESML v3.0.1 能源系统建模语言的零依赖 TypeScript / JavaScript 建模库（单一真源 SSOT）。
 *
 * 与 UI 框架（Vue / React / Svelte / 纯静态 ESML Studio）完全解耦：
 * - Lura.ts 专注 ESML v3.0.1 建模语义、社区运行库（`libesml-3.0.1-20270102-linux-x86_64.so` 等版本-日期标签运行库）
 *   一致的 Dim8 物理量纲推导、多任务声明、3NF 组件拓扑布局，以及标准 `/v1/jobs` 远端求解
 *   （含超时与外部 `AbortSignal` 区分）；
 * - ESML Studio Web 直接引用由本文件构建的 `dist/lura.js`，杜绝双份副本与手抄漂移。
 *
 * 维护团队：Ai4Energy · 数智能源研究组（西安交通大学 绿色氢电全国重点实验室 / 新能源科学技术与工程学院）
 *
 * @module @ai4energy/lura
 */

import type { Visual3nfBadgeV2 } from "./library.ts";

/**
 * Lura.ts SDK 当前发行版本号（与 `package.json` 保持单一真源一致）。
 */
export const LURA_VERSION = "0.1.0" as const;

/**
 * Lura.ts 支持并生成的 ESML 语言规范版本号。
 */
export const ESML_SPEC_VERSION = "3.0.1" as const;

/**
 * ESML v3.0 官方 XML 命名空间 URI。
 *
 * 所有通过 {@link Model.toXml}、{@link Project.toXml} 与 {@link Project.toLayoutJson} 导出的规范文档均强制携带该命名空间。
 */
export const ESML_V3_NS = "https://www.ai4energy.cn/esml/v3" as const;

/**
 * ESML v3.0 官方 Canonical XSD 必填根属性 `schema` 取值（`"esml/v3"`）。
 */
export const ESML_V3_SCHEMA = "esml/v3" as const;

/**
 * ESML v3.0.1 Canonical XSD (`SolverNameEnum`) 允许的求解器标识集合。
 */
export const CANONICAL_SOLVERS = [
  "tsit5",
  "rodas5p",
  "fbdf",
  "radau",
  "pureLp",
  "pureMilp",
  "pureNlp",
  "benders",
  "kktMpec",
  "ccg",
  "ipopt",
  "highs",
] as const;

/**
 * ESML v3.0.1 Canonical XSD (`SolverNameEnum`) 求解器名称联合类型。
 */
export type EsmlSolverName = (typeof CANONICAL_SOLVERS)[number];

/**
 * 社区运行库内置的 6 种基础参考工质列表（与 `pylura`、`Lura.jl`、`Lura.m` 完全一致）。
 */
export const ALLOWED_FLUIDS = ["water", "air", "co2", "r134a", "nh3", "ch4"] as const;

/**
 * 社区运行库内置工质联合类型。
 */
export type AllowedFluid = (typeof ALLOWED_FLUIDS)[number];

/**
 * 标准组件库加载、完整性校验与任务路由统一错误码（与 `pylura`、`Lura.jl`、`Lura.m` 完全对齐）。
 *
 * - `"LURA-LIB-001"`：标准库索引、视觉绑定或模型文件加载失败，或目标 `component_id` 不存在；
 * - `"LURA-LIB-002"`：在浏览器 / Lura.ts 环境中请求 `backend="local"`（未内置本地原生求解器）；
 * - `"LURA-LIB-003"`：对 `.esmlx` 加密模型包执行受限本地/明文导出或校验操作（仅商业版及旗舰求解内核支持）；
 * - `"LURA-LIB-004"`：标准库索引结构异常或组件 `.esml` / `.esml.xml` 的 SHA-256 校验失败；
 * - `"LURA-LIB-005"`：未配置远端 `ESML_SERVER_URL` / `server` / `host`，或远端 `/v1/jobs` 请求与求解失败。
 */
export type LuraLibErrorCode =
  | "LURA-LIB-001"
  | "LURA-LIB-002"
  | "LURA-LIB-003"
  | "LURA-LIB-004"
  | "LURA-LIB-005";

/**
 * Lura.ts 统一结构化库与远端路由异常，始终携带跨语言标准错误码 {@link LuraLibErrorCode}。
 */
export class LuraLibraryError extends Error {
  /** 标准机器可读错误码（形如 `"LURA-LIB-001"`）。 */
  readonly code: LuraLibErrorCode;
  /** 可选附加诊断上下文。 */
  readonly details?: Record<string, unknown>;

  /**
   * 构造一个携带标准错误码的异常实例。
   *
   * @param code - 错误码。
   * @param message - 面向用户的中文错误说明（若未以 `[code]` 开头则自动补全前缀）。
   * @param details - 可选附加诊断字段。
   */
  constructor(code: LuraLibErrorCode, message: string, details?: Record<string, unknown>) {
    const full = message.startsWith(`[${code}]`) ? message : `[${code}] ${message}`;
    super(full);
    this.name = "LuraLibraryError";
    this.code = code;
    this.details = details;
  }
}

/**
 * {@link inferTypeFromUnit} 可自动推导出的 ESML v3.0.1 Dim8 内建物理量类型名称。
 *
 * 未命中已知单位表时回退为 `"Real"`（无量纲实数）。
 */
export type EsmlPhysicalType =
  | "Time"
  | "Temperature"
  | "TemperatureDifference"
  | "Pressure"
  | "Power"
  | "Energy"
  | "SpecificEnthalpy"
  | "MassFlow"
  | "Density"
  | "Volume"
  | "Length"
  | "Velocity"
  | "Voltage"
  | "Current"
  | "Mass"
  | "Angle"
  | "MolarMass"
  | "Currency"
  | "EnergyPrice"
  | "Real";

/**
 * ESML 求解任务类型。
 *
 * - `"steady"`：稳态代数方程组求解；
 * - `"simulate"`：时域微分代数方程（ODE/DAE）动态仿真；
 * - `"optimize"`：带目标函数与决策变量约束的数学优化。
 */
export type TaskKind = "steady" | "simulate" | "optimize";

/**
 * 优化目标方向：`"min"` 表示最小化，`"max"` 表示最大化。
 */
export type ObjectiveSense = "min" | "max";

/**
 * 模型优化目标声明。
 */
export interface ObjectiveSpec {
  /** 优化方向（最小化或最大化）。 */
  sense: ObjectiveSense;
  /** ESML 目标表达式字符串（例如 `"0.02 * P_g1^2 + 12.0 * P_g1"`）。 */
  expr: string;
}

/**
 * {@link Model} 构造函数配置项。
 */
export interface ModelOptions {
  /**
   * 远端 ESML 求解服务基地址（例如 `"https://solve.ai4energy.cn"`）。
   * 仅用于提交 `/v1/jobs` 远端求解任务，不用于运行库或标准库下载。
   */
  host?: string;
  /** 模型默认时间单位（用于 `tspan` 生成，默认 `"s"`）。 */
  timeUnit?: string;
}

/**
 * {@link Model.param} 参数声明的可选配置对象（与 {@link Model.var} 的 `{ unit }` 风格保持一致）。
 */
export interface ParamOptions {
  /** 可选物理单位（如 `"MPa"`、`"kPa"`、`"K"`、`"degC"`、`"°C"`、`"kg/s"`）。 */
  unit?: string;
}

/**
 * ESML 模型常量参数声明。
 */
export interface ParamSpec {
  /** 参数标识符（需符合 ESML 标识符规范）。 */
  name: string;
  /** 参数数值（须为有限实数）。 */
  value: number;
  /** 可选物理单位（规范化后的 ESML 单位，如 `"MPa"`、`"kPa"`、`"K"`、`"degC"`、`"kg/s"`）。 */
  unit?: string;
}

/**
 * {@link Model.var} 变量声明的可选附加配置。
 */
export interface VarOptions {
  /** 变量下界；设置后将自动生成 `_lb_<name>` 不等式约束。 */
  lb?: number;
  /** 变量上界；设置后将自动生成 `_ub_<name>` 不等式约束。 */
  ub?: number;
  /** 可选物理单位，用于自动推导物理量类型并在 ESML/XML 中显式标注。 */
  unit?: string;
  /**
   * 在优化任务中显式标记该变量是否为优化决策变量（`decision var`）。
   * 若模型中未对任何变量设置 `decision`，优化模式下默认所有变量均视为决策变量。
   */
  decision?: boolean;
  /** 是否在默认任务中输出为观测量（`obs`），默认 `true`；设为 `false` 可隐藏内部辅助变量。 */
  observable?: boolean;
}

/**
 * ESML 模型状态/代数变量声明。
 */
export interface VarSpec extends VarOptions {
  /** 变量标识符。 */
  name: string;
  /** 变量初值（`init`），须为有限实数。 */
  init: number;
}

/**
 * 附加到 {@link Model} 的自定义 ESML 求解任务声明。
 */
export interface TaskSpec {
  /** 任务名称（如 `"design_point"`、`"transient_60s"`）。 */
  name: string;
  /** 任务类型（稳态、仿真或优化）。 */
  kind: TaskKind;
  /** 动态仿真时间区间 `[start, end]`（仅 `simulate` 任务生效）。 */
  tspan?: [number, number];
  /** `tspan` 对应的时间单位；未指定时继承模型默认 `timeUnit`（默认 `"s"`）。 */
  timeUnit?: string;
  /** 观测量路径列表（可写 `"T"` 或 `"m.T"`；省略时默认输出所有可观测变量）。 */
  obs?: string[];
  /** 优化任务选中的目标路径列表（可写 `"obj1"` 或 `"m.obj1"`）。 */
  select?: string[];
  /** 预留求解器提示标识。 */
  solver?: string;
}

/**
 * 远端 ESML `/v1/jobs` 求解或校验返回的标准结果对象。
 */
export interface SolveResult {
  /** 求解或校验是否成功收敛/通过。 */
  ok: boolean;
  /** 执行后端标识（Lura.ts 统一为 `"remote"`，与 `pylura` / `Lura.jl` 字段对齐）。 */
  backend: "remote";
  /** 远端任务唯一编号（同步直返或离线校验场景下可能为空）。 */
  jobId?: string;
  /**
   * 规范化变量值映射表：自动剥离 `m.` 实例前缀与 `[unit]` 单位后缀，
   * 支持跨语言统一按 `sol.values["P_out"]` 读取结果。
   */
  values: Record<string, number>;
  /** 按原始观测量路径索引的数值结果表（如 `{ "m.P_out [MPa]": 1.05 }`）。 */
  observables: Record<string, number>;
  /** 优化任务的最优目标函数值；非优化任务或无目标时为 `null` 或 `undefined`。 */
  objective?: number | null;
  /** 动态仿真时间轴数组（存在 `details.trajectory` 时自动提取至顶层）。 */
  time?: number[];
  /** 动态仿真变量时序轨迹表（存在 `details.trajectory.series` 时自动提取至顶层，并补齐规范化短键）。 */
  series?: Record<string, number[]>;
  /** 求解器返回的附加统计与诊断明细。 */
  details: Record<string, unknown>;
  /** 远端接口返回的原始 JSON 载荷，便于完整审计与二次解析。 */
  raw: Record<string, unknown>;
}

/**
 * {@link runRemoteEsml} 与 {@link Model.solve} 的远端求解请求配置。
 */
export interface RemoteSolveOptions {
  /**
   * 远端 ESML 求解服务基地址（例如 `"https://solve.ai4energy.cn"`）。
   * 省略时严格回退读取环境变量 `ESML_SERVER_URL`（仅用于远端求解，不用于下载）。
   */
  host?: string;
  /** 指定要执行的 ESML 任务名；省略时由服务端执行模型默认任务。 */
  task?: string;
  /** 访问令牌；省略时尝试读取环境变量 `ESML_API_KEY`。 */
  apiKey?: string;
  /** 全流程（提交 + 轮询 + 取结果）总超时时间（毫秒），默认 `30000`。 */
  timeoutMs?: number;
  /** 外部取消信号；触发后将抛出 `AbortError`，与内部超时 `ESML_TIMEOUT` 严格区分。 */
  signal?: AbortSignal;
  /** 提交给服务端的逻辑文件名（默认 `"studio_model.esml"`）。 */
  filename?: string;
  /** 可选自定义 `fetch` 实现（用于离线测试或受控代理）。 */
  fetchFn?: typeof fetch;
}

/**
 * {@link propsExpr} 物性表达式构造器的热力学状态输入参数（`(T, p)` 单相或 `(T, x)` 两相二选一）。
 */
export interface PropsStateOptions {
  /** 温度变量名或数值表达式（如 `"T_steam"` 或 `573.15`）。 */
  T: string | number;
  /** 压力变量名或数值表达式（单相查询，与 `x` 互斥）。 */
  p?: string | number;
  /** 干度变量名或数值表达式（两相饱和区查询，与 `p` 互斥）。 */
  x?: string | number;
}

/**
 * 远端求解超出 `timeoutMs` 限制时抛出的结构化超时错误对象。
 */
export interface EsmlTimeoutError extends Error {
  /** 固定错误名称 `"TimeoutError"`。 */
  name: "TimeoutError";
  /** 固定机器可读错误码 `"ESML_TIMEOUT"`。 */
  code: "ESML_TIMEOUT";
}

/**
 * 远端求解网络连接失败或服务不可达时抛出的结构化网络错误对象。
 */
export interface EsmlNetworkError extends Error {
  /** 固定机器可读错误码 `"ESML_NETWORK_ERROR"`。 */
  code: "ESML_NETWORK_ERROR";
  /** 请求失败的完整远端接口 URL。 */
  url: string;
  /** 底层原始异常（如 Node.js `TypeError: fetch failed`）。 */
  cause?: unknown;
}

/**
 * `.esmlx` 加密模型封装预留选项（工业商业版与旗舰求解内核专属）。
 */
export interface EsmlxExportOptions {
  /** 接收方公钥（与标准库组件接口兼容）。 */
  publicKey?: string;
  /** 接收方密钥标识或公钥内容。 */
  recipientKey?: string;
  /** 可选加密包有效期（ISO-8601 日期时间字符串）。 */
  expires?: string;
}

/**
 * 组件端口的基础可视化与拓扑定义（供 {@link Project} 与 ESML Studio 共用）。
 */
export interface CatalogPortDef {
  /** 组件内唯一端口标识（连接端点写法为 `<nodeId>.<portId>`）。 */
  id: string;
  /** 面向画布展示的端口名称（通常为中文标签）。 */
  name?: string;
  /** 端口流动/信号方向（如 `"in"`、`"out"`、`"bidir"`）。 */
  dir?: string;
  /** 端口附着在图元外框的方位（`"left"` / `"right"` / `"top"` / `"bottom"`）。 */
  side?: string;
  /** 映射后的 Studio 工质分类（如 `"water"`、`"co2"`、`"electric"`、`"process"`）。 */
  medium?: string;
}

/**
 * 组件可编辑参数的元数据与范围定义。
 */
export interface CatalogParamDef {
  /** 参数完整显示名称（中文）。 */
  label?: string;
  /** 画布徽章或紧凑面板使用的简短名称。 */
  shortLabel?: string;
  /** 默认数值。 */
  value?: number;
  /** 物理方程中的规范单位（无量纲时可为空字符串）。 */
  unit?: string;
  /** 界面展示优先采用的工程单位（例如 `"degC"` 或 `"(-)"`）。 */
  displayUnit?: string;
  /** 允许调节的最小值。 */
  min?: number;
  /** 允许调节的最大值。 */
  max?: number;
  /** 界面数值步进量。 */
  step?: number;
}

/**
 * 图元在 ESML Studio 画布上的默认尺寸（像素）。
 */
export interface VisualSizeDef {
  /** 图元宽度（px）。 */
  width: number;
  /** 图元高度（px）。 */
  height: number;
}

/**
 * 兼容 3NF v2 强类型徽章 {@link Visual3nfBadgeV2} 与自定义键值徽章的联合类型。
 */
export type VisualBadgeLike = Visual3nfBadgeV2 | Record<string, unknown>;

/**
 * 3NF 布局 JSON 中按组件类型（`kind`）归一化的图元视觉声明。
 */
export interface VisualElementSpec {
  /** 图标键名（对应 `visual-vocab.v2.json` 中的 `icon_keys`）。 */
  icon_key: string;
  /** 该类组件的端口定义列表。 */
  ports: CatalogPortDef[];
  /** 画布卡片区域排布顺序（默认 `["header", "metrics"]`）。 */
  badge_layout: string[];
  /** 可选实时运行指标/告警徽章声明列表。 */
  badges?: VisualBadgeLike[];
  /** 图元默认宽高（像素）。 */
  default_size: VisualSizeDef;
}

/**
 * 传入 {@link Project.connect} 与 {@link Project.toLayoutJson} 的组件目录条目最小结构约定。
 *
 * 与 {@link StudioCatalogEntry} 完全类型兼容，可直接把 `toStudioCatalogEntry(comp)` 的结果表传入。
 */
export interface CatalogEntryLike {
  /** 组件种类键（通常等于 `component_id`）。 */
  kind?: string;
  /** 图标键名。 */
  icon_key?: string;
  /** 用于端口合法性校验与布局导出的端口列表。 */
  ports?: CatalogPortDef[];
  /** 卡片排布区域列表。 */
  badge_layout?: string[];
  /** 指标与告警徽章列表。 */
  badges?: VisualBadgeLike[];
  /** 图元默认尺寸。 */
  default_size?: VisualSizeDef;
  /** 参数默认元数据表（用于补齐 3NF 布局中的 `parameters` 与 `parameterUnits`）。 */
  defaultParams?: Record<string, CatalogParamDef>;
}

/**
 * 常见工程单位别名映射（严格区分大小写，严禁将毫级 SI 词头 `mW`/`mPa`/`mJ` 折叠为兆级 `MW`/`MPa`/`MJ`）。
 */
const UNIT_ALIASES: Record<string, string> = {
  "°C": "degC",
  "℃": "degC",
  C: "degC",
  degc: "degC",
  pa: "Pa",
  kpa: "kPa",
  kpag: "kPag",
  pag: "Pag",
  Mpa: "MPa",
  Mpag: "MPag",
  m3: "m^3",
  m2: "m^2",
  l: "L",
  "kg/m3": "kg/m^3",
  "g/cm3": "g/cm^3",
  "m/s2": "m/s^2",
  kwh: "kWh",
  wh: "Wh",
  kw: "kW",
  gw: "GW",
  kj: "kJ",
  gj: "GJ",
  "kj/kg": "kJ/kg",
  "j/kg": "J/kg",
  "kj/s": "kJ/s",
  "j/s": "J/s",
  Mw: "MW",
  Mj: "MJ",
  Mwh: "MWh",
  "Mj/kg": "MJ/kg",
  kv: "kV",
  ka: "kA",
};

/**
 * 无 SI 词头大小写歧义的英文单词单位别名（不区分大小写匹配）。
 */
const WORD_UNIT_ALIASES: Record<string, string> = {
  degc: "degC",
  celsius: "degC",
  kelvin: "K",
  sec: "s",
  secs: "s",
  second: "s",
  seconds: "s",
  minute: "min",
  minutes: "min",
  hr: "h",
  hrs: "h",
  hour: "h",
  hours: "h",
  day: "d",
  days: "d",
  liter: "L",
  litre: "L",
};

const UNIT_TYPE_MAP: Record<string, EsmlPhysicalType> = {
  s: "Time",
  ms: "Time",
  us: "Time",
  min: "Time",
  h: "Time",
  d: "Time",
  K: "Temperature",
  degC: "Temperature",
  deltaK: "TemperatureDifference",
  Pa: "Pressure",
  kPa: "Pressure",
  MPa: "Pressure",
  bar: "Pressure",
  Pag: "Pressure",
  kPag: "Pressure",
  MPag: "Pressure",
  barg: "Pressure",
  W: "Power",
  kW: "Power",
  MW: "Power",
  GW: "Power",
  "kJ/s": "Power",
  "J/s": "Power",
  J: "Energy",
  kJ: "Energy",
  MJ: "Energy",
  GJ: "Energy",
  Wh: "Energy",
  kWh: "Energy",
  MWh: "Energy",
  "J/kg": "SpecificEnthalpy",
  "kJ/kg": "SpecificEnthalpy",
  "MJ/kg": "SpecificEnthalpy",
  "kg/s": "MassFlow",
  "kg/min": "MassFlow",
  "kg/h": "MassFlow",
  "g/s": "MassFlow",
  "g/min": "MassFlow",
  "g/h": "MassFlow",
  "kg/m^3": "Density",
  "g/cm^3": "Density",
  "g/L": "Density",
  "m^3": "Volume",
  L: "Volume",
  m: "Length",
  mm: "Length",
  cm: "Length",
  km: "Length",
  "m/s": "Velocity",
  "km/h": "Velocity",
  V: "Voltage",
  kV: "Voltage",
  A: "Current",
  kA: "Current",
  kg: "Mass",
  g: "Mass",
  rad: "Angle",
  "kg/mol": "MolarMass",
  CUR: "Currency",
  "CUR/kWh": "EnergyPrice",
  "CUR/MWh": "EnergyPrice",
};

const PROP_NAME_ALIASES: Record<string, string> = {
  h: "h",
  enthalpy: "enthalpy",
  s: "s",
  entropy: "entropy",
  rho: "rho",
  density: "density",
  mass_density: "mass_density",
  d: "rho",
  u: "u",
  internal_energy: "internal_energy",
  cp: "cp",
  cv: "cv",
  mu: "mu",
  visc: "mu",
  viscosity: "viscosity",
  k: "k",
  lambda: "k",
  thermal_conductivity: "thermal_conductivity",
  a: "a",
  sound_speed: "a",
  speed_of_sound: "speed_of_sound",
  v: "v",
  specific_volume: "specific_volume",
};

/**
 * 将常见工程单位写法（如 `"°C"`、`"℃"`、`"m3"`、`"kg/m3"`）规范化为 ESML v3.0.1 标准单位字符串。
 *
 * 与 `pylura` / `Lura.jl` / `Lura.m` 保持一致，避免将非 ASCII 符号透传至内核触发 `ESML-P000`。
 *
 * @param unit - 原始单位字符串（可选）。
 * @returns 规范化后的单位字符串；为空时返回 `undefined`。
 */
export function normalizeUnit(unit?: string): string | undefined {
  if (unit === undefined || unit === null) return undefined;
  const trimmed = String(unit).trim();
  if (!trimmed) return undefined;
  if (Object.prototype.hasOwnProperty.call(UNIT_ALIASES, trimmed)) {
    return UNIT_ALIASES[trimmed];
  }
  const lower = trimmed.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(WORD_UNIT_ALIASES, lower)) {
    return WORD_UNIT_ALIASES[lower];
  }
  return trimmed;
}

/**
 * 根据 ESML 物理单位字符串推导对应的 Dim8 物理量类型名（自动先执行 {@link normalizeUnit} 规范化）。
 *
 * @param unit - 物理单位（如 `"MPa"`、`"degC"`、`"°C"`、`"deltaK"`、`"kJ/kg"`、`"kg/s"`）。
 * @returns 对应的 ESML 物理量类型；未提供或未收录时返回 `"Real"`。
 */
export function inferTypeFromUnit(unit?: string): EsmlPhysicalType {
  const norm = normalizeUnit(unit);
  if (!norm) return "Real";
  return UNIT_TYPE_MAP[norm] ?? "Real";
}

/**
 * 构造符合 ESML v3.0.1 语法规范的热物性函数调用表达式（`props.tp_<fluid>_<prop>(T, p)` 或 `props.tx_<fluid>_<prop>(T, x)`）。
 *
 * 用于在 {@link Model.equation} 中零拼写错误地调用 Calor 热核内建物性函数，与 `pylura.props` / `Lura.jl` 语义对齐。
 *
 * @param prop - 物性名称或简称（如 `"h"`、`"enthalpy"`、`"s"`、`"rho"`、`"cp"`、`"mu"`、`"k"`）。
 * @param fluid - 工质名称（社区版内置 6 工质见 {@link ALLOWED_FLUIDS}，例如 `"water"`、`"co2"`）。
 * @param state - 热力学状态输入：`{ T, p }`（单相）或 `{ T, x }`（两相饱和区），`p` 与 `x` 必须二选一。
 * @returns 规范 ESML 物性调用表达式字符串（例如 `"props.tp_water_h(T_steam, p_steam)"`）。
 * @throws 当物性名、工质名或状态参数非法时抛出 `Error`。
 */
export function propsExpr(prop: string, fluid: string, state: PropsStateOptions): string {
  const propKey = String(prop ?? "").trim().toLowerCase();
  const canonicalProp = PROP_NAME_ALIASES[propKey] ?? (propKey && /^[a-z][a-z0-9_]*$/.test(propKey) ? propKey : "");
  if (!canonicalProp) {
    throw new Error(`非法物性名称：${String(prop)}`);
  }
  const fluidKey = String(fluid ?? "").trim().toLowerCase();
  if (!fluidKey || !/^[a-z][a-z0-9_]*$/.test(fluidKey)) {
    throw new Error(`非法工质名称：${String(fluid)}`);
  }
  const hasP = state.p !== undefined;
  const hasX = state.x !== undefined;
  if (hasP === hasX) {
    throw new Error("propsExpr 状态参数必须且仅能指定压力 p（单相）或干度 x（两相）之一。");
  }
  const fmtArg = (v: string | number, label: string): string => {
    if (typeof v === "number") return formatNum(v);
    const s = String(v ?? "").trim();
    if (!s) throw new Error(`propsExpr 缺少状态参数 ${label}`);
    return s;
  };
  const tArg = fmtArg(state.T, "T");
  if (hasP) {
    const pArg = fmtArg(state.p as string | number, "p");
    return `props.tp_${fluidKey}_${canonicalProp}(${tArg}, ${pArg})`;
  }
  const xArg = fmtArg(state.x as string | number, "x");
  return `props.tx_${fluidKey}_${canonicalProp}(${tArg}, ${xArg})`;
}

/**
 * 剥离观测量键中的 `m.` 默认实例前缀与尾部 `[unit]` 单位标注，生成跨语言一致的短键名。
 *
 * 例如 `"m.P_out [MPa]"` -> `"P_out"`，`"chiller.cap_ft [1]"` -> `"chiller.cap_ft"`。
 */
export function stripObservableKey(rawKey: string): string {
  let k = String(rawKey || "").trim();
  const unitIdx = k.indexOf(" [");
  if (unitIdx >= 0 && k.endsWith("]")) {
    k = k.slice(0, unitIdx).trim();
  }
  if (k.startsWith("m.")) {
    k = k.slice(2);
  }
  return k;
}

const CANONICAL_SOLVER_ALIASES: Record<string, EsmlSolverName> = {
  tsit5: "tsit5",
  rk45: "tsit5",
  rk4: "tsit5",
  rodas5p: "rodas5p",
  rodas: "rodas5p",
  fbdf: "fbdf",
  bdf: "fbdf",
  bdf2: "fbdf",
  radau: "radau",
  purelp: "pureLp",
  lp: "pureLp",
  puremilp: "pureMilp",
  milp: "pureMilp",
  purenlp: "pureNlp",
  nlp: "pureNlp",
  benders: "benders",
  kktmpec: "kktMpec",
  ccg: "ccg",
  ipopt: "ipopt",
  highs: "highs",
};

const CANVAS_MEDIUM_MAP: Record<string, "steam" | "water" | "gas" | "power" | "h2" | "signal"> = {
  steam: "steam",
  water: "water",
  gas: "gas",
  air: "gas",
  co2: "gas",
  sco2: "gas",
  flue_gas: "gas",
  natural_gas: "gas",
  refrigerant: "gas",
  power: "power",
  electric: "power",
  h2: "h2",
  hydrogen: "h2",
  signal: "signal",
  control: "signal",
};

const VALID_DURATION_UNITS = new Set(["ns", "us", "ms", "s", "min", "h", "d"]);

/**
 * 将求解器名称或常见别名（如 `"bdf"` -> `"fbdf"`、`"nlp"` -> `"pureNlp"`）规范化为 ESML v3.0.1 Canonical XSD
 * (`SolverNameEnum`) 认可的求解器标识。
 *
 * @param solver - 原始求解器名称或别名。
 * @returns 符合 `SolverNameEnum` 规范的求解器标识。
 * @throws 当求解器名称不在规范集合与别名表中时抛出 `Error`。
 */
export function normalizeSolverName(solver: string): EsmlSolverName {
  const key = String(solver ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
  const matched = CANONICAL_SOLVER_ALIASES[key];
  if (!matched) {
    throw new Error(
      `非法 ESML 求解器名称："${String(solver)}"（合法 Canonical SolverNameEnum：${CANONICAL_SOLVERS.join(", ")}）`,
    );
  }
  return matched;
}

function normalizeDurationUnit(unit?: string): string {
  const norm = normalizeUnit(unit) || "s";
  return VALID_DURATION_UNITS.has(norm) ? norm : "s";
}

function mapToCanvasMedium(raw?: string): "steam" | "water" | "gas" | "power" | "h2" | "signal" {
  const key = String(raw ?? "").trim().toLowerCase();
  if (!key) return "signal";
  return CANVAS_MEDIUM_MAP[key] ?? "signal";
}

function escapeXml(s: unknown): string {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function escapeEsmlString(s: unknown): string {
  return String(s ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll('"', '\\"')
    .replace(/\r?\n/g, " ");
}

function sanitizeEsmlIdent(raw: string, fallback = "LuraModel"): string {
  const cleaned = String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, "_")
    .replace(/^(\d)/, "m_$1");
  return cleaned || fallback;
}

function sanitizeUniqueIdent(raw: string, used: Set<string>, fallback = "item"): string {
  const base = sanitizeEsmlIdent(raw, fallback);
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  let idx = 2;
  while (used.has(`${base}_${idx}`)) idx += 1;
  const unique = `${base}_${idx}`;
  used.add(unique);
  return unique;
}

function formatNum(v: number): string {
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error(`非法数值参数：${String(v)}`);
  }
  const s = String(v);
  return s.includes(".") || s.includes("e") || s.includes("E") ? s : `${s}.0`;
}

/**
 * 解析并严格校验远端 ESML 求解服务基地址。
 *
 * 优先级：`explicitHost` > 环境变量 `ESML_SERVER_URL`（严格不读取已废弃历史变量，杜绝静默漂移）。
 * 该地址**仅用于远端求解接口 `/v1/jobs`**，绝不用于运行库或标准库下载。
 *
 * @param explicitHost - 调用方显式传入的服务基地址（可选）。
 * @returns 去除末尾多余斜杠后的规范 HTTP/HTTPS 基地址。
 * @throws 当未配置地址或协议不是 `http://` / `https://` 时抛出 `Error`。
 */
export function resolveEsmlHost(explicitHost?: string): string {
  const envObj = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const raw = (explicitHost || envObj?.ESML_SERVER_URL || "").trim();
  if (!raw) {
    throw new Error(
      "启用 remote 远端求解时必须传入 host 或设置环境变量 ESML_SERVER_URL（例如 https://solve.ai4energy.cn）；ESML_SERVER_URL 仅用于远端求解，不用于下载运行库或标准库。",
    );
  }
  if (!raw.startsWith("http://") && !raw.startsWith("https://")) {
    throw new Error(`远端 ESML 服务地址必须以 http:// 或 https:// 开头：${raw}`);
  }
  return raw.replace(/\/+$/, "");
}

const TERMINAL_SUCCESS_STATUSES = new Set(["succeeded", "completed", "done", "finished"]);
const TERMINAL_FAILURE_STATUSES = new Set(["failed", "cancelled", "timed_out", "error"]);

function makeTimeoutError(timeoutMs: number): EsmlTimeoutError {
  const err = new Error(
    `ESML 求解请求超时（>${timeoutMs} ms），请检查服务负载或模型规模`,
  ) as EsmlTimeoutError;
  err.name = "TimeoutError";
  err.code = "ESML_TIMEOUT";
  return err;
}

function extractNetworkCause(err: unknown): string {
  if (!(err instanceof Error)) {
    return String(err);
  }
  const cause = (err as { cause?: unknown }).cause;
  if (cause instanceof Error) {
    const causeCode = (cause as { code?: unknown }).code;
    const codeStr = typeof causeCode === "string" && causeCode ? causeCode : "";
    const agg = cause as { errors?: unknown[] };
    const aggMsg =
      !cause.message && Array.isArray(agg.errors) && agg.errors.length > 0
        ? agg.errors
            .map((e) => (e instanceof Error ? e.message || String((e as { code?: unknown }).code ?? e) : String(e)))
            .filter(Boolean)
            .join("; ")
        : cause.message;
    const detail = aggMsg || codeStr || cause.name;
    return detail && detail !== err.message ? `${err.message} (${detail})` : err.message;
  }
  return err.message || err.name;
}

function makeRemoteNetworkError(
  err: unknown,
  url: string,
  base: string,
  hasApiKey: boolean,
): EsmlNetworkError {
  const reason = extractNetworkCause(err);
  const apiKeyHint = hasApiKey
    ? "2) 确认已配置的 ESML_API_KEY 有效且具备目标服务访问权限；"
    : "2) 确认已配置环境变量 ESML_API_KEY（或传入 apiKey 选项，当前未检测到密钥）；";
  const wrapped = new Error(
    `无法连接远端 ESML 求解服务（${url}）：${reason}。\n` +
      `排查指引：\n` +
      `  1) 检查 ESML_SERVER_URL（当前目标：${base}）服务是否已启动且网络可达（若访问本地或内网服务，请先清理 http_proxy / https_proxy 环境变量）；\n` +
      `  ${apiKeyHint}\n` +
      `  3) 若需在离线或本地环境跑通建模与求解闭环，可参考 examples/01_node_model_xml_and_remote.ts 中的本地桥接/模拟服务启动方式，或先调用 m.toEsml() / m.toXml() 导出规范模型。`,
    { cause: err },
  ) as EsmlNetworkError;
  wrapped.code = "ESML_NETWORK_ERROR";
  wrapped.url = url;
  return wrapped;
}

async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal,
  remoteContext?: { base: string; hasApiKey: boolean },
): Promise<Response> {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, Math.max(50, timeoutMs));
  const onAbort = () => ctrl.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      throw new DOMException("请求已取消", "AbortError");
    }
    externalSignal.addEventListener("abort", onAbort, { once: true });
  }
  try {
    return await fetchImpl(url, { ...init, signal: ctrl.signal });
  } catch (err) {
    if (timedOut && !externalSignal?.aborted) {
      throw makeTimeoutError(timeoutMs);
    }
    if (
      externalSignal?.aborted ||
      (err instanceof DOMException && err.name === "AbortError") ||
      (err instanceof Error && err.name === "AbortError") ||
      err instanceof LuraLibraryError ||
      (err instanceof Error && err.name === "TimeoutError" && (err as { code?: unknown }).code === "ESML_TIMEOUT")
    ) {
      throw err;
    }
    if (remoteContext) {
      throw makeRemoteNetworkError(err, url, remoteContext.base, remoteContext.hasApiKey);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener("abort", onAbort);
  }
}

function toNumberArray(val: unknown): number[] | undefined {
  if (!Array.isArray(val)) return undefined;
  const out: number[] = [];
  for (const item of val) {
    if (typeof item !== "number" || !Number.isFinite(item)) return undefined;
    out.push(item);
  }
  return out;
}

/**
 * 将远端 `/v1/jobs` 返回的原始 JSON 载荷归一化为跨语言一致的 {@link SolveResult}。
 *
 * 自动填充：
 * - `backend: "remote"`；
 * - `values`（剥离 `m.` 前缀与 `[unit]` 后缀的规范键值表）；
 * - 顶层动态仿真轨迹 `time` / `series`（从 `details.trajectory` 或顶层提取）。
 */
export function normalizeSolveResult(
  raw: Record<string, unknown>,
  jobId?: string,
): SolveResult {
  const inner = (typeof raw.result === "object" && raw.result !== null
    ? raw.result
    : raw) as Record<string, unknown>;
  const obsRaw = (inner.observables ?? {}) as Record<string, unknown>;
  const observables: Record<string, number> = {};
  const values: Record<string, number> = {};
  for (const [k, v] of Object.entries(obsRaw)) {
    if (typeof v === "number") {
      observables[k] = v;
      values[stripObservableKey(k)] = v;
    }
  }
  const details = (typeof inner.details === "object" && inner.details !== null
    ? inner.details
    : {}) as Record<string, unknown>;

  const traj = (typeof details.trajectory === "object" && details.trajectory !== null
    ? details.trajectory
    : null) as Record<string, unknown> | null;
  const time = toNumberArray(inner.time) ?? toNumberArray(traj?.t) ?? toNumberArray(traj?.time);

  const rawSeriesObj = (typeof inner.series === "object" && inner.series !== null
    ? inner.series
    : typeof traj?.series === "object" && traj?.series !== null
      ? traj.series
      : null) as Record<string, unknown> | null;
  let series: Record<string, number[]> | undefined;
  if (rawSeriesObj) {
    const built: Record<string, number[]> = {};
    for (const [k, arrVal] of Object.entries(rawSeriesObj)) {
      const nums = toNumberArray(arrVal);
      if (!nums) continue;
      built[k] = nums;
      const cleanKey = stripObservableKey(k);
      if (!(cleanKey in built)) {
        built[cleanKey] = nums;
      }
    }
    if (Object.keys(built).length > 0) {
      series = built;
    }
  }

  const resolvedJobId =
    jobId || (typeof raw.job_id === "string" && raw.job_id ? raw.job_id : undefined);

  return {
    ok: true,
    backend: "remote",
    ...(resolvedJobId ? { jobId: resolvedJobId } : {}),
    values,
    observables,
    objective: typeof inner.objective === "number" ? inner.objective : null,
    ...(time ? { time } : {}),
    ...(series ? { series } : {}),
    details,
    raw,
  };
}

/**
 * 统一的远端 `/v1/jobs` 异步提交、状态轮询与结果获取执行器（供 {@link runRemoteEsml} 与 {@link runJob} 共用）。
 *
 * - 双发 `Authorization: Bearer` 与 `X-Ai4E-Key` 鉴权头，确保四语言 SDK 网关契约一致；
 * - 识别 `succeeded` / `completed` / `done` / `finished` 全部成功终态与 `failed` / `cancelled` / `timed_out` 失败终态；
 * - 对明文 `.esml` 与加密 `.esmlx` 均完整执行异步轮询状态机，杜绝 202 排队态误判成功。
 */
export async function executeRemoteJobPayload(
  payload: Record<string, unknown>,
  options: RemoteSolveOptions = {},
): Promise<SolveResult> {
  const base = resolveEsmlHost(options.host);
  const envObj = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const apiKey = String(options.apiKey ?? envObj?.ESML_API_KEY ?? "").trim();
  const timeoutMs = options.timeoutMs ?? 30_000;
  const signal = options.signal;
  const fetchImpl = options.fetchFn ?? ((input: string | URL | Request, init?: RequestInit) => globalThis.fetch(input, init));
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
    headers["X-Ai4E-Key"] = apiKey;
  }

  const remoteCtx = { base, hasApiKey: Boolean(apiKey) };
  const deadline = Date.now() + timeoutMs;
  const subResp = await fetchWithTimeout(
    fetchImpl,
    `${base}/v1/jobs`,
    {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    },
    timeoutMs,
    signal,
    remoteCtx,
  );
  if (!subResp.ok) {
    const txt = await subResp.text().catch(() => "");
    const authTip =
      subResp.status === 401 || subResp.status === 403
        ? "（请确认已正确配置 ESML_API_KEY 或 apiKey 选项）"
        : "";
    throw new Error(`ESML 求解服务提交失败 HTTP ${subResp.status}${authTip}: ${txt}`);
  }
  const sub = (await subResp.json()) as Record<string, unknown>;
  const subStatus = String(sub.status ?? "").trim().toLowerCase();

  // 支持服务端同步直返完整结果（未进入异步排队态）
  if (
    sub.ok === true &&
    !["queued", "pending", "running"].includes(subStatus) &&
    (sub.observables !== undefined || sub.result !== undefined)
  ) {
    return normalizeSolveResult(sub, typeof sub.job_id === "string" ? sub.job_id : undefined);
  }

  const jobId = String(sub.job_id ?? sub.id ?? "");
  if (!jobId) throw new Error("ESML 求解服务未返回 job_id");

  let finalStatus = subStatus;
  if (!TERMINAL_SUCCESS_STATUSES.has(finalStatus) && !TERMINAL_FAILURE_STATUSES.has(finalStatus)) {
    while (true) {
      if (signal?.aborted) throw new DOMException("请求已取消", "AbortError");
      const remain = deadline - Date.now();
      if (remain <= 0) {
        throw makeTimeoutError(timeoutMs);
      }
      const stResp = await fetchWithTimeout(
        fetchImpl,
        `${base}/v1/jobs/${encodeURIComponent(jobId)}`,
        { headers },
        remain,
        signal,
        remoteCtx,
      );
      if (!stResp.ok) {
        const txt = await stResp.text().catch(() => "");
        throw new Error(`查询求解任务状态失败 HTTP ${stResp.status}: ${txt}`);
      }
      const st = (await stResp.json()) as { status?: string };
      finalStatus = String(st.status ?? "").trim().toLowerCase();
      if (TERMINAL_SUCCESS_STATUSES.has(finalStatus) || TERMINAL_FAILURE_STATUSES.has(finalStatus)) {
        break;
      }
      if (Date.now() > deadline) {
        throw makeTimeoutError(timeoutMs);
      }
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  const remainForRes = deadline - Date.now();
  if (remainForRes <= 0) {
    throw makeTimeoutError(timeoutMs);
  }
  const resResp = await fetchWithTimeout(
    fetchImpl,
    `${base}/v1/jobs/${encodeURIComponent(jobId)}/result`,
    { headers },
    remainForRes,
    signal,
    remoteCtx,
  );
  if (!resResp.ok) {
    const txt = await resResp.text().catch(() => "");
    if (TERMINAL_FAILURE_STATUSES.has(finalStatus)) {
      throw new Error(`ESML 远端任务终止（status=${finalStatus}），获取结果失败 HTTP ${resResp.status}: ${txt}`);
    }
    throw new Error(`获取求解结果失败 HTTP ${resResp.status}: ${txt}`);
  }
  const raw = (await resResp.json()) as Record<string, unknown>;
  const ok = Boolean(raw.ok);
  if (!ok) {
    throw new Error(`ESML 求解失败：${String(raw.error ?? raw.message ?? JSON.stringify(raw))}`);
  }
  return normalizeSolveResult(raw, jobId);
}

/**
 * 将 ESML v3.0.1 源码提交至远端 `/v1/jobs` 求解服务，轮询状态并取回结构化求解结果。
 *
 * - 统一双发 `Authorization: Bearer` 与 `X-Ai4E-Key` 鉴权头；
 * - 识别 `succeeded` / `completed` / `done` / `finished` 全部终态；
 * - 支持通过 `options.timeoutMs` 控制端到端总超时（超时抛出 {@link EsmlTimeoutError}，`code === "ESML_TIMEOUT"`）；
 * - 支持通过 `options.signal` 传入外部 `AbortSignal`（主动取消抛出 `DOMException("AbortError")`）。
 *
 * @param esmlSource - 完整的 ESML-T 源码文本。
 * @param options - 远端服务地址、任务名、密钥、超时与取消信号等选项。
 * @returns 归一化后的 {@link SolveResult} 对象（含规范化 `values` 及动态 `time` / `series`）。
 * @throws 当地址非法、网络失败、超时、外部取消或求解未收敛时抛出异常。
 */
export async function runRemoteEsml(
  esmlSource: string,
  options: RemoteSolveOptions = {},
): Promise<SolveResult> {
  return executeRemoteJobPayload(
    {
      source_esml: esmlSource,
      filename: options.filename || "studio_model.esml",
      ...(options.task ? { task: options.task } : {}),
    },
    options,
  );
}

/**
 * 声明式 ESML v3.0.1 机理模型构建器。
 *
 * 支持链式声明参数、变量、上下界、代数/微分方程、优化目标与多求解任务，
 * 并可无损导出规范 ESML-T 文本（{@link toEsml}）、带官方 `xmlns` 的 ESML v3.0.1 XML（{@link toXml}），
 * 或直接通过 {@link solve} 提交至远端 `/v1/jobs` 求解服务。
 *
 * @example
 * ```ts
 * const m = new Model("HeaterBalance", { host: "https://solve.ai4energy.cn" })
 *   .param("P_in", 1.2, "MPa")
 *   .param("dP", 150, "kPa")
 *   .var("P_out", 1.0, { unit: "MPa" })
 *   .equation("P_out = P_in - dP");
 * console.log(m.toEsml());
 * ```
 */
export class Model {
  /** 模型名称（导出 ESML 时会自动做标识符规范化）。 */
  readonly name: string;
  /** 模型绑定的默认远端求解服务基地址（可选）。 */
  readonly host?: string;
  /** 动态仿真默认时间单位（默认 `"s"`）。 */
  timeUnit: string;
  /** 已声明的常量参数清单。 */
  readonly params: ParamSpec[] = [];
  /** 已声明的变量清单。 */
  readonly vars: VarSpec[] = [];
  /** 已声明的等式方程与不等式约束表达式清单。 */
  readonly equations: string[] = [];
  /** 附加挂载的自定义求解任务清单。 */
  readonly tasks: TaskSpec[] = [];
  /** 优化目标声明（调用 {@link minimize} 或 {@link maximize} 后存在）。 */
  objective?: ObjectiveSpec;
  /** 模型级默认仿真时间区间 `[t0, t1]`。 */
  tspan?: [number, number];

  /**
   * 创建一个新的 ESML 模型构建器实例。
   *
   * @param name - 模型名称，默认 `"LuraModel"`。
   * @param opts - 可选远端求解地址与默认时间单位配置。
   */
  constructor(name = "LuraModel", opts: ModelOptions = {}) {
    this.name = name;
    this.host = opts.host;
    this.timeUnit = normalizeUnit(opts.timeUnit) || "s";
  }

  private assertFreshSymbol(rawName: string, kindLabel: string): string {
    const clean = String(rawName ?? "").trim();
    if (!clean || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(clean)) {
      throw new Error(`非法${kindLabel}标识符："${String(rawName)}"（须以字母或下划线开头，仅含字母/数字/下划线）`);
    }
    if (this.params.some((p) => p.name === clean) || this.vars.some((v) => v.name === clean)) {
      throw new Error(`重复声明符号名："${clean}"（同一模型内参数与变量名必须唯一）`);
    }
    return clean;
  }

  /**
   * 声明一个模型常量参数（`param`）。
   *
   * 同时兼容位置单位写法 `param("P_in", 1.2, "MPa")` 与选项对象写法 `param("P_in", 1.2, { unit: "MPa" })`。
   *
   * @param name - 参数名。
   * @param value - 参数数值（须为有限实数）。
   * @param unitOrOpts - 可选物理单位字符串或 `{ unit }` 选项对象。
   * @returns 当前模型实例，支持链式调用。
   */
  param(name: string, value: number, unitOrOpts?: string | ParamOptions): this {
    const cleanName = this.assertFreshSymbol(name, "参数");
    const numVal = Number(value);
    if (!Number.isFinite(numVal)) {
      throw new Error(`参数 "${cleanName}" 数值必须为有限实数：${String(value)}`);
    }
    const rawUnit = typeof unitOrOpts === "string" ? unitOrOpts : unitOrOpts?.unit;
    const unit = normalizeUnit(rawUnit);
    this.params.push({ name: cleanName, value: numVal, unit });
    return this;
  }

  /**
   * 声明一个模型变量（`var` 或优化模式下的 `decision var`）。
   *
   * 在构造期立即校验唯一性、有限实数与 `lb <= ub` 边界合法性。
   *
   * @param name - 变量名。
   * @param init - 变量初值，默认 `0`。
   * @param opts - 上下界、单位、决策变量标记与可观测性配置。
   * @returns 当前模型实例，支持链式调用。
   */
  var(name: string, init = 0, opts: VarOptions = {}): this {
    const cleanName = this.assertFreshSymbol(name, "变量");
    const numInit = Number(init);
    if (!Number.isFinite(numInit)) {
      throw new Error(`变量 "${cleanName}" 初值必须为有限实数：${String(init)}`);
    }
    let lb: number | undefined;
    let ub: number | undefined;
    if (opts.lb !== undefined) {
      lb = Number(opts.lb);
      if (!Number.isFinite(lb)) {
        throw new Error(`变量 "${cleanName}" 下界 lb 必须为有限实数：${String(opts.lb)}`);
      }
    }
    if (opts.ub !== undefined) {
      ub = Number(opts.ub);
      if (!Number.isFinite(ub)) {
        throw new Error(`变量 "${cleanName}" 上界 ub 必须为有限实数：${String(opts.ub)}`);
      }
    }
    if (lb !== undefined && ub !== undefined && lb > ub) {
      throw new Error(`变量 "${cleanName}" 下界 lb (${lb}) 不能大于上界 ub (${ub})`);
    }
    const unit = normalizeUnit(opts.unit);
    this.vars.push({
      name: cleanName,
      init: numInit,
      ...(lb !== undefined ? { lb } : {}),
      ...(ub !== undefined ? { ub } : {}),
      ...(unit !== undefined ? { unit } : {}),
      ...(opts.decision !== undefined ? { decision: opts.decision } : {}),
      ...(opts.observable !== undefined ? { observable: opts.observable } : {}),
    });
    return this;
  }

  /**
   * 添加一条等式方程（`eq`）或不等式约束（含 `<=` / `>=` 时自动导出为 `con`）。
   *
   * @param expr - ESML 方程或约束表达式字符串。
   * @returns 当前模型实例，支持链式调用。
   */
  equation(expr: string): this {
    const clean = String(expr ?? "").trim();
    if (!clean) {
      throw new Error("方程表达式不能为空");
    }
    this.equations.push(clean);
    return this;
  }

  /**
   * 设置最小化优化目标（自动将默认任务模式推导为 `"optimize"`）。
   *
   * @param expr - 目标表达式字符串。
   * @returns 当前模型实例，支持链式调用。
   */
  minimize(expr: string): this {
    this.objective = { sense: "min", expr: String(expr).trim() };
    return this;
  }

  /**
   * 设置最大化优化目标（自动将默认任务模式推导为 `"optimize"`）。
   *
   * @param expr - 目标表达式字符串。
   * @returns 当前模型实例，支持链式调用。
   */
  maximize(expr: string): this {
    this.objective = { sense: "max", expr: String(expr).trim() };
    return this;
  }

  /**
   * 设置模型默认动态仿真时间区间（自动将默认任务模式推导为 `"simulate"`）。
   *
   * @param t0 - 起始时刻。
   * @param t1 - 终止时刻。
   * @param unit - 时间单位，默认 `"s"`。
   * @returns 当前模型实例，支持链式调用。
   */
  setTspan(t0: number, t1: number, unit = "s"): this {
    const n0 = Number(t0);
    const n1 = Number(t1);
    if (!Number.isFinite(n0) || !Number.isFinite(n1) || n1 < n0) {
      throw new Error(`非法仿真时间区间 tspan：[${String(t0)}, ${String(t1)}]`);
    }
    this.tspan = [n0, n1];
    this.timeUnit = normalizeUnit(unit) || "s";
    return this;
  }

  /**
   * 附加一个命名求解任务（支持在同一模型上挂载多个稳态、仿真或优化任务）。
   *
   * @param spec - 自定义任务声明对象。
   * @returns 当前模型实例，支持链式调用。
   */
  task(spec: TaskSpec): this {
    this.tasks.push(spec);
    return this;
  }

  /**
   * 根据当前是否声明优化目标、仿真时间区间或 `der(...)` 微分项，自动推导默认求解模式。
   *
   * @returns 推导得到的 {@link TaskKind}。
   */
  inferMode(): TaskKind {
    if (this.objective) return "optimize";
    if (this.tspan || this.equations.some((e) => e.includes("der("))) return "simulate";
    return "steady";
  }

  private extractReferencedVars(expr: string, varIndex: Map<string, number>): number[] {
    const seen = new Set<number>();
    const out: number[] = [];
    const re = /(?<![.\w])([A-Za-z_][A-Za-z0-9_]*)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(expr)) !== null) {
      const idx = varIndex.get(m[1]);
      if (idx !== undefined && !seen.has(idx)) {
        seen.add(idx);
        out.push(idx);
      }
    }
    return out;
  }

  /**
   * 为优化模式规划 `decision var` 与缩减空间状态变量（Reduced-Space NLP 二部图最大匹配，对齐 `Lura.jl`）：
   * - 未显式指定 `decision` 时，自动将等式匹配到内部消元状态变量 `var`（保留至少 1 个自由决策变量），
   *   使内核内层 Newton-Raphson 将等式残差精确解至 `1e-12`；
   * - 任何仅含决策变量的未匹配等式一律转为 `con`，严禁裸发 `eq` 被内核忽略导致违约假解。
   */
  private planOptimization(mode: TaskKind): {
    decisionVars: Set<string>;
    constraintEqIndices: Set<number>;
  } {
    const decisionVars = new Set<string>();
    const constraintEqIndices = new Set<number>();
    if (mode !== "optimize") {
      return { decisionVars, constraintEqIndices };
    }

    const varIndex = new Map<string, number>(this.vars.map((v, i) => [v.name, i]));
    const hasExplicit = this.vars.some((v) => v.decision !== undefined);

    if (hasExplicit) {
      for (const v of this.vars) {
        if (v.decision === true) decisionVars.add(v.name);
      }
      this.equations.forEach((eq, idx) => {
        if (eq.includes("<=") || eq.includes(">=")) return;
        const refs = this.extractReferencedVars(eq, varIndex);
        if (refs.length > 0 && refs.every((vi) => decisionVars.has(this.vars[vi].name))) {
          constraintEqIndices.add(idx);
        }
      });
      return { decisionVars, constraintEqIndices };
    }

    // 隐式决策模式：结构化二部图最大匹配（缩减空间优化）
    const nVars = this.vars.length;
    if (nVars <= 1) {
      for (const v of this.vars) decisionVars.add(v.name);
      this.equations.forEach((eq, idx) => {
        if (!eq.includes("<=") && !eq.includes(">=")) constraintEqIndices.add(idx);
      });
      return { decisionVars, constraintEqIndices };
    }

    const eqIndices: number[] = [];
    const adj = new Map<number, number[]>();

    this.equations.forEach((eq, ei) => {
      if (eq.includes("<=") || eq.includes(">=") || eq.includes("der(")) return;
      const refs = this.extractReferencedVars(eq, varIndex);
      if (refs.length === 0) return;
      eqIndices.push(ei);

      const eqPos = eq.indexOf("=");
      const lhsBare = eqPos > 0 ? eq.slice(0, eqPos).trim() : "";
      const rhsBare = eqPos > 0 ? eq.slice(eqPos + 1).trim() : "";

      const cands = [...refs].sort((a, b) => {
        const va = this.vars[a];
        const vb = this.vars[b];
        const score = (v: VarSpec, vi: number): [number, number, number] => {
          const isExplicitDef =
            (v.name === lhsBare || v.name === rhsBare) && v.lb === undefined && v.ub === undefined;
          if (isExplicitDef) return [0, 0, vi];
          if (v.lb === undefined && v.ub === undefined) return [1, 0, vi];
          const span =
            v.lb !== undefined && v.ub !== undefined ? -(v.ub - v.lb) : Number.NEGATIVE_INFINITY;
          return [2, span, -vi];
        };
        const sa = score(va, a);
        const sb = score(vb, b);
        if (sa[0] !== sb[0]) return sa[0] - sb[0];
        if (sa[1] !== sb[1]) return sa[1] - sb[1];
        return sa[2] - sb[2];
      });
      adj.set(ei, cands);
    });

    eqIndices.sort((a, b) => {
      const la = adj.get(a)?.length ?? 0;
      const lb = adj.get(b)?.length ?? 0;
      return la !== lb ? la - lb : a - b;
    });

    const matchVarToEq = new Map<number, number>();
    const augment = (ei: number, visited: Set<number>): boolean => {
      for (const vi of adj.get(ei) ?? []) {
        if (visited.has(vi)) continue;
        visited.add(vi);
        const prevEq = matchVarToEq.get(vi);
        if (prevEq === undefined || augment(prevEq, visited)) {
          matchVarToEq.set(vi, ei);
          return true;
        }
      }
      return false;
    };

    const maxState = nVars - 1;
    for (const ei of eqIndices) {
      if (matchVarToEq.size >= maxState) break;
      augment(ei, new Set<number>());
    }

    const stateVarIndices = new Set<number>(matchVarToEq.keys());
    const matchedEqIndices = new Set<number>(matchVarToEq.values());

    this.vars.forEach((v, vi) => {
      if (!stateVarIndices.has(vi)) {
        decisionVars.add(v.name);
      }
    });

    this.equations.forEach((eq, ei) => {
      if (eq.includes("<=") || eq.includes(">=")) return;
      if (matchedEqIndices.has(ei)) return;
      const refs = this.extractReferencedVars(eq, varIndex);
      if (refs.length > 0 && refs.every((vi) => decisionVars.has(this.vars[vi].name))) {
        constraintEqIndices.add(ei);
      }
    });

    return { decisionVars, constraintEqIndices };
  }

  private hasTypedUnit(v: VarSpec): boolean {
    return Boolean(v.unit && inferTypeFromUnit(v.unit) !== "Real");
  }

  private resolveObsEntry(rawObs: string, varByName: Map<string, VarSpec>): { path: string; unit?: string } {
    const trimmed = String(rawObs).trim();
    const bracketMatch = /^(.+?)\s*\[([^\]]+)\]$/.exec(trimmed);
    if (bracketMatch) {
      const rawPath = bracketMatch[1].trim();
      const pathPart = rawPath.startsWith("m.") ? rawPath : `m.${rawPath}`;
      const unit = normalizeUnit(bracketMatch[2]);
      return { path: pathPart, ...(unit ? { unit } : {}) };
    }
    const pathPart = trimmed.startsWith("m.") ? trimmed : `m.${trimmed}`;
    const bare = trimmed.startsWith("m.") ? trimmed.slice(2) : trimmed;
    const matched = varByName.get(bare);
    return { path: pathPart, ...(matched?.unit ? { unit: matched.unit } : {}) };
  }

  /**
   * 导出符合 ESML v3.0.1 语法规范的纯物理文本源码（ESML-T）。
   *
   * - 带物理量纲变量的上下界自动生成同量纲 `_lb_val_*` / `_ub_val_*` 辅助参数，严格通过 Dim8 量纲检查；
   * - 优化模式自动执行缩减空间匹配与纯决策变量等式约束保护，杜绝违约假解。
   *
   * @returns 完整可解析的 ESML v3.0.1 文本字符串。
   */
  toEsml(): string {
    const mode = this.inferMode();
    const { decisionVars, constraintEqIndices } = this.planOptimization(mode);
    const varByName = new Map<string, VarSpec>(this.vars.map((v) => [v.name, v]));
    const ident = sanitizeEsmlIdent(this.name, "LuraModel");
    const modelName = `${ident}Model`;
    const lines: string[] = [`esml ${ident} version "${ESML_SPEC_VERSION}"`, "", `model ${modelName} {`];

    for (const p of this.params) {
      const ty = inferTypeFromUnit(p.unit);
      const u = p.unit ? ` [${p.unit}]` : "";
      lines.push(`  param ${p.name} : ${ty}${u} = ${formatNum(p.value)}`);
    }
    // 带物理量纲变量的上下界生成同量纲参数，严格满足 ESML Dim8 量纲一致性
    for (const v of this.vars) {
      if (!this.hasTypedUnit(v)) continue;
      const ty = inferTypeFromUnit(v.unit);
      const u = ` [${v.unit}]`;
      if (v.lb !== undefined) {
        lines.push(`  param _lb_val_${v.name} : ${ty}${u} = ${formatNum(v.lb)}`);
      }
      if (v.ub !== undefined) {
        lines.push(`  param _ub_val_${v.name} : ${ty}${u} = ${formatNum(v.ub)}`);
      }
    }
    for (const v of this.vars) {
      const ty = inferTypeFromUnit(v.unit);
      const u = v.unit ? ` [${v.unit}]` : "";
      const prefix = decisionVars.has(v.name) ? "decision var" : "var";
      lines.push(`  ${prefix} ${v.name} : ${ty}${u} init ${formatNum(v.init)}`);
    }
    for (const v of this.vars) {
      const typed = this.hasTypedUnit(v);
      if (v.lb !== undefined) {
        const rhs = typed ? `_lb_val_${v.name}` : formatNum(v.lb);
        lines.push(`  con _lb_${v.name} : ${v.name} >= ${rhs}`);
      }
      if (v.ub !== undefined) {
        const rhs = typed ? `_ub_val_${v.name}` : formatNum(v.ub);
        lines.push(`  con _ub_${v.name} : ${v.name} <= ${rhs}`);
      }
    }
    this.equations.forEach((eq, idx) => {
      const isIneq = eq.includes("<=") || eq.includes(">=");
      const kw = isIneq || constraintEqIndices.has(idx) ? "con" : "eq";
      lines.push(`  ${kw} e${idx + 1} : ${eq}`);
    });
    if (this.objective) {
      lines.push("  var obj_expr_1 : Real init 0.0");
      lines.push(`  eq eq_obj_expr_1 : obj_expr_1 = ${this.objective.expr}`);
      lines.push(`  obj ${this.objective.sense} obj1 : obj_expr_1`);
    }
    lines.push("}", "", "system S {", `  inst m : ${modelName}`, "}", "");

    lines.push(`task lura_${mode} : ${mode} (system=S) {`);
    if (mode === "simulate" && this.tspan) {
      const tu = normalizeDurationUnit(this.timeUnit);
      lines.push(`  tspan ${formatNum(this.tspan[0])}${tu} .. ${formatNum(this.tspan[1])}${tu}`);
    }
    if (this.objective) lines.push("  select m.obj1");
    for (const v of this.vars) {
      if (v.observable === false) continue;
      const u = v.unit ? ` [${v.unit}]` : "";
      lines.push(`  obs m.${v.name}${u}`);
    }
    lines.push("}");

    for (const tk of this.tasks) {
      const tkName = sanitizeEsmlIdent(tk.name, "task");
      lines.push("", `task ${tkName} : ${tk.kind} (system=S) {`);
      if (tk.tspan) {
        const tu = normalizeDurationUnit(tk.timeUnit || this.timeUnit);
        lines.push(`  tspan ${formatNum(tk.tspan[0])}${tu} .. ${formatNum(tk.tspan[1])}${tu}`);
      }
      const selects =
        tk.select && tk.select.length > 0
          ? tk.select
          : tk.kind === "optimize" && this.objective
            ? ["obj1"]
            : [];
      for (const s of selects) lines.push(`  select ${s.startsWith("m.") ? s : `m.${s}`}`);
      if (tk.solver && tk.solver.trim()) {
        lines.push(`  solver ${normalizeSolverName(tk.solver)}`);
      }
      const obsList = tk.obs?.length ? tk.obs : this.vars.filter((v) => v.observable !== false).map((v) => v.name);
      for (const o of obsList) {
        const resolved = this.resolveObsEntry(o, varByName);
        const u = resolved.unit ? ` [${resolved.unit}]` : "";
        lines.push(`  obs ${resolved.path}${u}`);
      }
      lines.push("}");
    }
    return lines.join("\n") + "\n";
  }

  /**
   * 导出 100% 通过官方 Canonical W3C XSD 1.0 (`esml-v3-canonical.xsd`) 校验、并与社区运行库
   * （`libesml-3.0.1-20270102-linux-x86_64.so` / `esml-3.0.1-20270102-windows-x86_64.dll`）完全一致的标准 XML 文档。
   *
   * 严格遵循 `EsmlType` / `ModelType` / `SystemType` / `TaskType` 的容器层与元素顺序约束：
   * `xmlns="https://www.ai4energy.cn/esml/v3"`、`schema="esml/v3"`、`version="3.0.1"`，
   * 依次封装 `<models>`（`<parameters>` / `<variables>` / `<equations>` / `<constraints>` / `<objectives>`）、
   * `<systems>`（`<instances>`）与 `<tasks>`（`<tspan>` / `<selectObjective>` / `<solver>` / `<observables>`），
   * 并附带 `<?esml-t-canonical ... ?>` 无损源码处理指令。
   *
   * @returns 完整的 UTF-8 Canonical ESML v3.0.1 XML 字符串。
   */
  toXml(): string {
    const mode = this.inferMode();
    const { decisionVars, constraintEqIndices } = this.planOptimization(mode);
    const varByName = new Map<string, VarSpec>(this.vars.map((v) => [v.name, v]));
    const ident = sanitizeEsmlIdent(this.name, "LuraModel");
    const modelName = `${ident}Model`;
    const canonicalEsml = this.toEsml().trimEnd().replaceAll("?>", "? >");

    const paramLines: string[] = [];
    for (const p of this.params) {
      const u = p.unit ? ` unit="${escapeXml(p.unit)}"` : "";
      paramLines.push(
        `        <parameter name="${escapeXml(p.name)}" type="${inferTypeFromUnit(p.unit)}" default="${formatNum(p.value)}"${u}/>`,
      );
    }
    for (const v of this.vars) {
      if (!this.hasTypedUnit(v)) continue;
      const ty = inferTypeFromUnit(v.unit);
      const u = ` unit="${escapeXml(v.unit)}"`;
      if (v.lb !== undefined) {
        paramLines.push(
          `        <parameter name="_lb_val_${escapeXml(v.name)}" type="${ty}" default="${formatNum(v.lb)}"${u}/>`,
        );
      }
      if (v.ub !== undefined) {
        paramLines.push(
          `        <parameter name="_ub_val_${escapeXml(v.name)}" type="${ty}" default="${formatNum(v.ub)}"${u}/>`,
        );
      }
    }

    const varLines: string[] = [];
    for (const v of this.vars) {
      const role = decisionVars.has(v.name) ? ' decision="true"' : "";
      const u = v.unit ? ` unit="${escapeXml(v.unit)}"` : "";
      varLines.push(
        `        <variable name="${escapeXml(v.name)}" type="${inferTypeFromUnit(v.unit)}"${role}${u} initial="${formatNum(v.init)}"/>`,
      );
    }
    if (this.objective) {
      varLines.push('        <variable name="obj_expr_1" type="Real" initial="0.0"/>');
    }

    const eqLines: string[] = [];
    const conLines: string[] = [];
    for (const v of this.vars) {
      const typed = this.hasTypedUnit(v);
      if (v.lb !== undefined) {
        const rhs = typed ? `_lb_val_${v.name}` : formatNum(v.lb);
        conLines.push(
          `        <constraint name="_lb_${escapeXml(v.name)}">${escapeXml(v.name)} &gt;= ${escapeXml(rhs)}</constraint>`,
        );
      }
      if (v.ub !== undefined) {
        const rhs = typed ? `_ub_val_${v.name}` : formatNum(v.ub);
        conLines.push(
          `        <constraint name="_ub_${escapeXml(v.name)}">${escapeXml(v.name)} &lt;= ${escapeXml(rhs)}</constraint>`,
        );
      }
    }
    this.equations.forEach((eq, idx) => {
      const isIneq = eq.includes("<=") || eq.includes(">=");
      if (isIneq || constraintEqIndices.has(idx)) {
        conLines.push(`        <constraint name="e${idx + 1}">${escapeXml(eq)}</constraint>`);
      } else {
        eqLines.push(`        <equation name="e${idx + 1}">${escapeXml(eq)}</equation>`);
      }
    });
    if (this.objective) {
      eqLines.push(`        <equation name="eq_obj_expr_1">obj_expr_1 = ${escapeXml(this.objective.expr)}</equation>`);
    }

    const xml: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<esml xmlns="${ESML_V3_NS}" schema="${ESML_V3_SCHEMA}" name="${escapeXml(ident)}" version="${ESML_SPEC_VERSION}">`,
      "  <models>",
      `    <model name="${escapeXml(modelName)}">`,
    ];
    if (paramLines.length > 0) {
      xml.push("      <parameters>", ...paramLines, "      </parameters>");
    }
    if (varLines.length > 0) {
      xml.push("      <variables>", ...varLines, "      </variables>");
    }
    if (eqLines.length > 0) {
      xml.push("      <equations>", ...eqLines, "      </equations>");
    }
    if (conLines.length > 0) {
      xml.push("      <constraints>", ...conLines, "      </constraints>");
    }
    if (this.objective) {
      xml.push(
        "      <objectives>",
        `        <objective name="obj1" sense="${escapeXml(this.objective.sense)}">obj_expr_1</objective>`,
        "      </objectives>",
      );
    }
    xml.push(
      "    </model>",
      "  </models>",
      "  <systems>",
      '    <system name="S">',
      "      <instances>",
      `        <instance name="m" model="${escapeXml(modelName)}"/>`,
      "      </instances>",
      "    </system>",
      "  </systems>",
      "  <tasks>",
      `    <task name="lura_${mode}" kind="${mode}" system="S">`,
    );
    if (mode === "simulate" && this.tspan) {
      const tu = normalizeDurationUnit(this.timeUnit);
      xml.push(
        `      <tspan start="${formatNum(this.tspan[0])}${escapeXml(tu)}" end="${formatNum(this.tspan[1])}${escapeXml(tu)}"/>`,
      );
    }
    if (this.objective) {
      xml.push('      <selectObjective path="m.obj1"/>');
    }
    const defaultObsLines: string[] = [];
    for (const v of this.vars) {
      if (v.observable === false) continue;
      const u = v.unit ? ` unit="${escapeXml(v.unit)}"` : "";
      defaultObsLines.push(`        <observable path="m.${escapeXml(v.name)}"${u}/>`);
    }
    if (defaultObsLines.length > 0) {
      xml.push("      <observables>", ...defaultObsLines, "      </observables>");
    }
    xml.push("    </task>");

    for (const tk of this.tasks) {
      const tkName = sanitizeEsmlIdent(tk.name, "task");
      xml.push(`    <task name="${escapeXml(tkName)}" kind="${escapeXml(tk.kind)}" system="S">`);
      if (tk.tspan) {
        const tu = normalizeDurationUnit(tk.timeUnit || this.timeUnit);
        xml.push(
          `      <tspan start="${formatNum(tk.tspan[0])}${escapeXml(tu)}" end="${formatNum(tk.tspan[1])}${escapeXml(tu)}"/>`,
        );
      }
      const selects =
        tk.select && tk.select.length > 0
          ? tk.select
          : tk.kind === "optimize" && this.objective
            ? ["obj1"]
            : [];
      if (selects.length === 1) {
        const p = selects[0].startsWith("m.") ? selects[0] : `m.${selects[0]}`;
        xml.push(`      <selectObjective path="${escapeXml(p)}"/>`);
      } else if (selects.length >= 2) {
        xml.push('      <multiObjective method="weightedSum">');
        for (const s of selects) {
          const p = s.startsWith("m.") ? s : `m.${s}`;
          xml.push(`        <objTerm path="${escapeXml(p)}" weight="1.0"/>`);
        }
        xml.push("      </multiObjective>");
      }
      if (tk.solver && tk.solver.trim()) {
        xml.push(`      <solver name="${escapeXml(normalizeSolverName(tk.solver))}"/>`);
      }
      const obsList = tk.obs?.length ? tk.obs : this.vars.filter((v) => v.observable !== false).map((v) => v.name);
      const tkObsLines: string[] = [];
      for (const o of obsList) {
        const resolved = this.resolveObsEntry(o, varByName);
        const u = resolved.unit ? ` unit="${escapeXml(resolved.unit)}"` : "";
        tkObsLines.push(`        <observable path="${escapeXml(resolved.path)}"${u}/>`);
      }
      if (tkObsLines.length > 0) {
        xml.push("      <observables>", ...tkObsLines, "      </observables>");
      }
      xml.push("    </task>");
    }
    xml.push("  </tasks>", `  <?esml-t-canonical\n${canonicalEsml}\n?>`, "</esml>");
    return xml.join("\n") + "\n";
  }

  /**
   * 导出加密模型包 `.esmlx`（工业商业版与旗舰求解内核专属功能，开源前端抛出 `[LURA-LIB-003]` 守卫异常）。
   *
   * @param _opts - 接收方公钥与有效期等预留参数。
   * @throws 始终抛出携带 `LURA-LIB-003` 的 {@link LuraLibraryError}。
   */
  toEsmlx(_opts: EsmlxExportOptions = {}): never {
    throw new LuraLibraryError(
      "LURA-LIB-003",
      ".esmlx 加密模型封装与纯内存解密直算仅面向 Ai4Energy 工业商业版及旗舰求解内核提供" +
        "（用于保护核心机理方程与行业模型库知识产权）。" +
        "详情请参阅 RUNTIME_LICENSE.md 或联系项目组邮箱 mingtao@xjtu.edu.cn。",
    );
  }

  /**
   * 将当前模型导出为 ESML-T 并提交至远端 `/v1/jobs` 求解服务执行求解。
   *
   * @param opts - 远端求解配置；省略 `host` 时回退使用构造时传入的 `this.host` 或环境变量 `ESML_SERVER_URL`。
   * @returns 远端求解结果 {@link SolveResult}。
   */
  async solve(opts: RemoteSolveOptions = {}): Promise<SolveResult> {
    return runRemoteEsml(this.toEsml(), {
      host: opts.host ?? this.host,
      task: opts.task,
      apiKey: opts.apiKey,
      timeoutMs: opts.timeoutMs,
      signal: opts.signal,
      filename: opts.filename ?? `${sanitizeEsmlIdent(this.name)}.esml`,
      fetchFn: opts.fetchFn,
    });
  }
}

/**
 * 画布中的单个设备/组件实例节点。
 */
export interface CanvasNode {
  /** 画布内唯一节点标识（如 `"pump"`、`"chiller_1"`）。 */
  id: string;
  /** 组件种类键（可与标准库 `component_id` 或 Studio 目录 `kind` 对应）。 */
  kind: string;
  /** 节点显示标题（省略时默认回退为 `id`）。 */
  label?: string;
  /** 工程位号（如 `"P-101"`、`"CH-01"`）。 */
  tag?: string;
  /** 画布横坐标（像素，导出时自动四舍五入为整数）。 */
  x: number;
  /** 画布纵坐标（像素，导出时自动四舍五入为整数）。 */
  y: number;
  /** 该实例覆盖或配置的参数键值表。 */
  params: Record<string, number | string>;
  /** 节点级参数元数据覆写（可选，导出 3NF 布局时与目录默认元数据合并）。 */
  paramSpecs?: Record<string, CatalogParamDef>;
}

/**
 * 画布中两个组件端口之间的有向连接边。
 */
export interface CanvasEdge {
  /** 边唯一标识（自动生成形如 `"edge_1"`）。 */
  id?: string;
  /** 起点端点，格式为 `"<nodeId>.<portId>"`。 */
  from: string;
  /** 终点端点，格式为 `"<nodeId>.<portId>"`。 */
  to: string;
  /** 工质或信号类别（如 `"water"`、`"steam"`、`"electric"`、`"process"`）。 */
  medium?: string;
}

/**
 * {@link Project} 项目级元信息。
 */
export interface ProjectMeta {
  /** 模板标识（默认 `"custom"`）。 */
  templateId?: string;
  /** 项目展示标题（默认回退为项目名）。 */
  title?: string;
  /** 所属行业标签（默认 `"综合能源"`）。 */
  industry?: string;
}

/**
 * 3NF 布局 JSON 中的项目元信息段。
 */
export interface Layout3nfMeta {
  /** 项目展示标题。 */
  title: string;
  /** 模板标识。 */
  templateId: string;
  /** 所属行业。 */
  industry: string;
}

/**
 * 3NF 布局 JSON 中归一化后的节点表条目。
 */
export interface Layout3nfNode {
  /** 节点唯一标识。 */
  id: string;
  /** 组件种类键。 */
  kind: string;
  /** 工程位号。 */
  tag: string;
  /** 节点显示标题。 */
  label: string;
  /** 整数像素横坐标。 */
  x: number;
  /** 整数像素纵坐标。 */
  y: number;
  /** 节点参数浅拷贝。 */
  params: Record<string, number | string>;
}

/**
 * 3NF 布局 JSON 中经端口合法性过滤后的连线表条目。
 */
export interface Layout3nfEdge {
  /** 边唯一标识。 */
  id: string;
  /** 起点端点 `"<nodeId>.<portId>"`。 */
  from: string;
  /** 终点端点 `"<nodeId>.<portId>"`。 */
  to: string;
  /** 工质/信号类别。 */
  medium: string;
}

/**
 * 3NF 布局 JSON 中的扁平参数实例表行记录。
 */
export interface Layout3nfParameter {
  /** 所属节点标识。 */
  nodeId: string;
  /** 参数键名（对应 ESML 参数符号）。 */
  key: string;
  /** 当前参数值。 */
  value: number | string;
  /** 物理规范单位（无量纲时为空字符串）。 */
  unit: string;
  /** 界面展示单位（无量纲时默认 `"(-)"`）。 */
  displayUnit: string;
}

/**
 * 3NF 布局 JSON 中按组件类型归档的单位字典条目。
 */
export interface Layout3nfParamUnit {
  /** 物理规范单位。 */
  unit: string;
  /** 界面展示单位。 */
  displayUnit: string;
}

/**
 * {@link Project.toLayoutJson} 导出的标准 3NF 独立画布布局 JSON（`esml-studio-layout/3nf/v3.0`）。
 *
 * 严格遵循第三范式（3NF）物理与视觉解耦原则：节点坐标、端口连线、参数表、单位字典与图元视觉声明
 * 均独立存储，不污染纯物理 `.esml` 机理源码。
 */
export interface Layout3nfJson {
  /** 布局架构标识，固定为 `"esml-studio-layout/3nf/v3.0"`。 */
  schema: "esml-studio-layout/3nf/v3.0";
  /** 布局架构版本号，固定为 `"3.0"`。 */
  schemaVersion: "3.0";
  /** 官方 ESML v3.0 命名空间 URI。 */
  xmlns: typeof ESML_V3_NS;
  /** 项目名称。 */
  project: string;
  /** 项目元信息。 */
  meta: Layout3nfMeta;
  /** 归一化节点实例表。 */
  nodes: Layout3nfNode[];
  /** 经端口与节点校验后的连线表。 */
  edges: Layout3nfEdge[];
  /** 扁平化的节点参数明细表。 */
  parameters: Layout3nfParameter[];
  /** 按 `kind -> paramKey` 归一化的参数单位字典（仅当存在参数元数据时输出）。 */
  parameterUnits?: Record<string, Record<string, Layout3nfParamUnit>>;
  /** 按 `kind` 归一化的图元视觉元素表（仅当传入组件目录且命中节点类型时输出）。 */
  visualElements?: Record<string, VisualElementSpec>;
}

function splitEndpoint(endpoint: string): [string, string] | null {
  const s = String(endpoint || "").trim();
  const dot = s.indexOf(".");
  if (dot <= 0 || dot >= s.length - 1) return null;
  return [s.slice(0, dot), s.slice(dot + 1)];
}

interface ProjectCanonicalParam {
  name: string;
  type: EsmlPhysicalType;
  unit?: string;
  value: number;
}

interface ProjectCanonicalModel {
  name: string;
  params: ProjectCanonicalParam[];
  stateVar: string;
  stateInit: number;
  portVars: string[];
  anchoredPorts: string[];
}

interface ProjectCanonicalInstance {
  name: string;
  model: string;
  x: number;
  y: number;
  stateVar: string;
  isCanvasNode: boolean;
  overrides: Array<{ param: string; value: number; unit?: string }>;
}

interface ProjectCanonicalEdge {
  name: string;
  from: string;
  to: string;
  medium: "steam" | "water" | "gas" | "power" | "h2" | "signal";
}

interface ProjectCanonicalPlan {
  ident: string;
  title: string;
  description: string;
  canvasW: number;
  canvasH: number;
  models: ProjectCanonicalModel[];
  instances: ProjectCanonicalInstance[];
  edges: ProjectCanonicalEdge[];
}

/**
 * 面向 ESML Studio / Vue / React 拖拉拽画布的 3NF 组件拓扑与独立布局模型。
 *
 * 与具体前端视图框架完全解耦，负责节点增删、基于组件目录的端口连线校验、
 * 强类型 3NF 布局 JSON（{@link Layout3nfJson}）导出，以及符合官方 Canonical XSD (`esml-v3-canonical.xsd`)
 * 的 ESML-T（{@link toEsml}）与 ESML v3.0.1 XML（{@link toXml}）导出。
 */
export class Project {
  /** 项目名称。 */
  name: string;
  /** 模板标识。 */
  templateId: string;
  /** 项目展示标题。 */
  title: string;
  /** 所属行业标签。 */
  industry: string;
  /** 当前画布中的节点列表。 */
  nodes: CanvasNode[] = [];
  /** 当前画布中的连线列表。 */
  edges: CanvasEdge[] = [];
  private _edgeSeq = 0;

  /**
   * 创建一个画布拓扑项目实例。
   *
   * @param name - 项目名称，默认 `"StudioProject"`。
   * @param meta - 项目标题、模板与行业元信息。
   */
  constructor(name = "StudioProject", meta: ProjectMeta = {}) {
    this.name = name;
    this.templateId = meta.templateId || "custom";
    this.title = meta.title || name;
    this.industry = meta.industry || "综合能源";
  }

  /**
   * 向画布添加一个设备/组件节点。
   *
   * @param node - 节点配置；`x` / `y` 坐标将自动四舍五入为像素整数。
   * @returns 当前项目实例，支持链式调用。
   * @throws 当 `node.id` 与已有节点冲突时抛出 `Error`。
   */
  addNode(node: CanvasNode): this {
    if (this.nodes.some((n) => n.id === node.id)) {
      throw new Error(`节点标识重复：${node.id}`);
    }
    this.nodes.push({
      id: node.id,
      kind: node.kind,
      label: node.label || node.id,
      tag: node.tag || "",
      x: Math.round(node.x),
      y: Math.round(node.y),
      params: { ...(node.params || {}) },
      ...(node.paramSpecs ? { paramSpecs: { ...node.paramSpecs } } : {}),
    });
    return this;
  }

  /**
   * 移除指定节点，并级联清理与其相连的全部边。
   *
   * @param nodeId - 要移除的节点标识。
   * @returns 当前项目实例，支持链式调用。
   */
  removeNode(nodeId: string): this {
    this.nodes = this.nodes.filter((n) => n.id !== nodeId);
    this.edges = this.edges.filter((e) => !e.from.startsWith(`${nodeId}.`) && !e.to.startsWith(`${nodeId}.`));
    return this;
  }

  /**
   * 连接两个节点的指定端口。
   *
   * 默认模式下自动忽略非法端点、自环、重复边与不在目录端口表中的非法端口；
   * 传入 `{ strict: true }` 时对非法端点、自环、缺失节点与非法端口显式抛出中文错误。
   *
   * @param from - 起点端点，格式 `"<nodeId>.<portId>"`。
   * @param to - 终点端点，格式 `"<nodeId>.<portId>"`。
   * @param medium - 工质或信号类别，默认 `"process"`。
   * @param catalogByKind - 可选组件目录映射表（如 `Record<string, StudioCatalogEntry>`），用于校验两端端口是否存在。
   * @param opts - 可选严格校验开关 `{ strict?: boolean }`。
   * @returns 当前项目实例，支持链式调用。
   */
  connect(
    from: string,
    to: string,
    medium = "process",
    catalogByKind?: Record<string, CatalogEntryLike> | null,
    opts?: { strict?: boolean },
  ): this {
    const strict = opts?.strict === true;
    const f = splitEndpoint(from);
    const t = splitEndpoint(to);
    if (!f || !t) {
      if (strict) throw new Error(`非法端口端点格式：from="${from}", to="${to}"（应为 "<nodeId>.<portId>"）`);
      return this;
    }
    const [fromId, fromPort] = f;
    const [toId, toPort] = t;
    if (fromId === toId) {
      if (strict) throw new Error(`禁止节点自环连线：${from} -> ${to}`);
      return this;
    }

    if (this.nodes.length > 0) {
      const fromNode = this.nodes.find((n) => n.id === fromId);
      const toNode = this.nodes.find((n) => n.id === toId);
      if (!fromNode || !toNode) {
        if (strict) throw new Error(`连线引用了不存在的节点：${!fromNode ? fromId : toId}`);
        return this;
      }
      if (catalogByKind) {
        const fPorts = catalogByKind[fromNode.kind]?.ports;
        const tPorts = catalogByKind[toNode.kind]?.ports;
        if (fPorts && !fPorts.some((p) => p.id === fromPort)) {
          if (strict) throw new Error(`节点 ${fromId}（${fromNode.kind}）不存在端口 "${fromPort}"`);
          return this;
        }
        if (tPorts && !tPorts.some((p) => p.id === toPort)) {
          if (strict) throw new Error(`节点 ${toId}（${toNode.kind}）不存在端口 "${toPort}"`);
          return this;
        }
      }
    }

    const exists = this.edges.some((e) => e.from === from && e.to === to);
    if (!exists) {
      this._edgeSeq += 1;
      this.edges.push({ id: `edge_${this._edgeSeq}`, from, to, medium });
    }
    return this;
  }

  /**
   * 按数组下标或边标识断开一条连线。
   *
   * @param edgeIndexOrId - 连线在 `edges` 中的索引（`number`）或边标识（`string`，如 `"edge_1"`）。
   * @returns 当前项目实例，支持链式调用。
   */
  disconnect(edgeIndexOrId: number | string): this {
    if (typeof edgeIndexOrId === "number") {
      this.edges.splice(edgeIndexOrId, 1);
    } else {
      this.edges = this.edges.filter((e) => e.id !== edgeIndexOrId);
    }
    return this;
  }

  /**
   * 导出标准 3NF 独立布局 JSON（节点表、端口校验后的连线表、参数表、单位字典与图元视觉声明，与物理方程严格解耦）。
   *
   * @param catalogByKind - 可选组件目录映射表（可直接传入 `toStudioCatalogEntry` 产出的 `Record<string, StudioCatalogEntry>`）。
   * @returns 强类型 3NF 布局对象 {@link Layout3nfJson}。
   */
  toLayoutJson(catalogByKind?: Record<string, CatalogEntryLike> | null): Layout3nfJson {
    const nodeMap = new Map(this.nodes.map((n) => [n.id, n]));
    const cleanEdges = this.edges.filter((e) => {
      const f = splitEndpoint(e.from);
      const t = splitEndpoint(e.to);
      if (!f || !t) return false;
      const fromNode = nodeMap.get(f[0]);
      const toNode = nodeMap.get(t[0]);
      if (!fromNode || !toNode || f[0] === t[0]) return false;
      if (catalogByKind) {
        const fPorts = catalogByKind[fromNode.kind]?.ports;
        const tPorts = catalogByKind[toNode.kind]?.ports;
        if (fPorts && !fPorts.some((p) => p.id === f[1])) return false;
        if (tPorts && !tPorts.some((p) => p.id === t[1])) return false;
      }
      return true;
    });

    const parameterUnits: Record<string, Record<string, Layout3nfParamUnit>> = {};
    const visualElements: Record<string, VisualElementSpec> = {};
    const parameters: Layout3nfParameter[] = [];

    for (const n of this.nodes) {
      const entry = catalogByKind?.[n.kind];
      if (entry && !visualElements[n.kind]) {
        const badgeLayout = Array.isArray(entry.badge_layout)
          ? [...entry.badge_layout]
          : ["header", "metrics"];
        visualElements[n.kind] = {
          icon_key: entry.icon_key || n.kind,
          ports: (entry.ports || []).map((p) => ({ ...p })),
          badge_layout: badgeLayout,
          ...(Array.isArray(entry.badges) ? { badges: entry.badges.map((b) => ({ ...b })) } : {}),
          default_size: entry.default_size
            ? { width: entry.default_size.width, height: entry.default_size.height }
            : { width: 224, height: 116 },
        };
      }
      const defParams = entry?.defaultParams || {};
      const mergedSpecs: Record<string, CatalogParamDef> = { ...defParams, ...(n.paramSpecs || {}) };
      if (Object.keys(mergedSpecs).length > 0) {
        const unitMap: Record<string, Layout3nfParamUnit> = parameterUnits[n.kind] || {};
        for (const [pk, spec] of Object.entries(mergedSpecs)) {
          unitMap[pk] = { unit: spec.unit || "", displayUnit: spec.displayUnit || spec.unit || "(-)" };
        }
        parameterUnits[n.kind] = unitMap;
      }
      for (const [pk, val] of Object.entries(n.params || {})) {
        const spec = mergedSpecs[pk];
        parameters.push({
          nodeId: n.id,
          key: pk,
          value: val,
          unit: spec?.unit || "",
          displayUnit: spec?.displayUnit || spec?.unit || "(-)",
        });
      }
    }

    return {
      schema: "esml-studio-layout/3nf/v3.0",
      schemaVersion: "3.0",
      xmlns: ESML_V3_NS,
      project: this.name,
      meta: {
        title: this.title,
        templateId: this.templateId,
        industry: this.industry,
      },
      nodes: this.nodes.map((n) => ({
        id: n.id,
        kind: n.kind,
        tag: n.tag || "",
        label: n.label || n.id,
        x: Math.round(n.x),
        y: Math.round(n.y),
        params: { ...n.params },
      })),
      edges: cleanEdges.map((e, idx) => ({
        id: e.id || `edge_${idx + 1}`,
        from: e.from,
        to: e.to,
        medium: e.medium || "process",
      })),
      parameters,
      ...(Object.keys(parameterUnits).length > 0 ? { parameterUnits } : {}),
      ...(Object.keys(visualElements).length > 0 ? { visualElements } : {}),
    };
  }

  private buildCanonicalPlan(catalogByKind?: Record<string, CatalogEntryLike> | null): ProjectCanonicalPlan {
    const ident = sanitizeEsmlIdent(this.name, "StudioProject");
    const title = this.title || this.name || ident;
    const description = `industry=${this.industry}; templateId=${this.templateId}`;

    if (this.nodes.length === 0) {
      const placeholderModel = `${ident}Placeholder`;
      return {
        ident,
        title,
        description,
        canvasW: 1200,
        canvasH: 800,
        models: [
          {
            name: placeholderModel,
            params: [],
            stateVar: "state",
            stateInit: 0,
            portVars: [],
            anchoredPorts: [],
          },
        ],
        instances: [
          {
            name: "root",
            model: placeholderModel,
            x: 0,
            y: 0,
            stateVar: "state",
            isCanvasNode: false,
            overrides: [],
          },
        ],
        edges: [],
      };
    }

    const usedInstNames = new Set<string>();
    const rawIdToInst = new Map<string, string>();
    const nodeByRawId = new Map<string, CanvasNode>();
    let maxX = 0;
    let maxY = 0;
    for (const n of this.nodes) {
      const instName = sanitizeUniqueIdent(n.id, usedInstNames, "node");
      rawIdToInst.set(n.id, instName);
      nodeByRawId.set(n.id, n);
      if (Number.isFinite(n.x)) maxX = Math.max(maxX, Math.round(n.x));
      if (Number.isFinite(n.y)) maxY = Math.max(maxY, Math.round(n.y));
    }

    // 过滤有效连线并按并查集构造生成树，确保系统方程与变量严格 1:1 平衡（零过约束/零奇异雅可比）
    const ufParent = new Map<string, string>();
    const ufFind = (k: string): string => {
      let cur = ufParent.get(k);
      if (!cur) {
        ufParent.set(k, k);
        return k;
      }
      while (cur !== ufParent.get(cur)) {
        cur = ufParent.get(cur) as string;
      }
      let p = k;
      while (p !== cur) {
        const next = ufParent.get(p) as string;
        ufParent.set(p, cur);
        p = next;
      }
      return cur;
    };

    const usedEdgeNames = new Set<string>();
    const activeEdges: Array<{
      name: string;
      fromInst: string;
      fromPort: string;
      toInst: string;
      toPort: string;
      medium: "steam" | "water" | "gas" | "power" | "h2" | "signal";
    }> = [];
    const portsByInst = new Map<string, Set<string>>();
    const fromEndpoints = new Set<string>();
    const allEndpoints: string[] = [];
    const seenEndpoints = new Set<string>();

    const recordEndpoint = (inst: string, port: string, isFrom: boolean): string => {
      const ep = `${inst}.${port}`;
      if (!portsByInst.has(inst)) portsByInst.set(inst, new Set<string>());
      portsByInst.get(inst)?.add(port);
      if (!seenEndpoints.has(ep)) {
        seenEndpoints.add(ep);
        allEndpoints.push(ep);
      }
      if (isFrom) fromEndpoints.add(ep);
      return ep;
    };

    this.edges.forEach((e, idx) => {
      const f = splitEndpoint(e.from);
      const t = splitEndpoint(e.to);
      if (!f || !t || f[0] === t[0]) return;
      const fromNode = nodeByRawId.get(f[0]);
      const toNode = nodeByRawId.get(t[0]);
      if (!fromNode || !toNode) return;
      if (catalogByKind) {
        const fPorts = catalogByKind[fromNode.kind]?.ports;
        const tPorts = catalogByKind[toNode.kind]?.ports;
        if (fPorts && !fPorts.some((p) => p.id === f[1])) return;
        if (tPorts && !tPorts.some((p) => p.id === t[1])) return;
      }
      const fromInst = rawIdToInst.get(f[0]) as string;
      const toInst = rawIdToInst.get(t[0]) as string;
      const fromPort = sanitizeEsmlIdent(f[1], "port_out");
      const toPort = sanitizeEsmlIdent(t[1], "port_in");
      const epFrom = `${fromInst}.${fromPort}`;
      const epTo = `${toInst}.${toPort}`;
      const rf = ufFind(epFrom);
      const rt = ufFind(epTo);
      if (rf === rt) return; // 跳过同连通分量冗余环边，避免产生线性相关奇异方程
      ufParent.set(rt, rf);
      recordEndpoint(fromInst, fromPort, true);
      recordEndpoint(toInst, toPort, false);
      const edgeName = sanitizeUniqueIdent(e.id || `edge_${idx + 1}`, usedEdgeNames, "edge");
      activeEdges.push({
        name: edgeName,
        fromInst,
        fromPort,
        toInst,
        toPort,
        medium: mapToCanvasMedium(e.medium),
      });
    });

    // 每个端口连通分量精确选取 1 个锚点端口施加内部定值方程，其余 K-1 个端口由 <connection> 唯一求解
    const compMembers = new Map<string, string[]>();
    for (const ep of allEndpoints) {
      const root = ufFind(ep);
      if (!compMembers.has(root)) compMembers.set(root, []);
      compMembers.get(root)?.push(ep);
    }
    const anchoredEndpoints = new Set<string>();
    for (const members of compMembers.values()) {
      const chosen = members.find((ep) => fromEndpoints.has(ep)) ?? members[0];
      if (chosen) anchoredEndpoints.add(chosen);
    }

    const usedModelNames = new Set<string>();
    const modelBySig = new Map<string, ProjectCanonicalModel>();
    const models: ProjectCanonicalModel[] = [];
    const instances: ProjectCanonicalInstance[] = [];

    for (const n of this.nodes) {
      const instName = rawIdToInst.get(n.id) as string;
      const portVars = Array.from(portsByInst.get(instName) ?? []);
      const portSet = new Set<string>(portVars);
      const anchoredPorts = portVars.filter((pv) => anchoredEndpoints.has(`${instName}.${pv}`));

      const entry = catalogByKind?.[n.kind];
      const mergedSpecs: Record<string, CatalogParamDef> = {
        ...(entry?.defaultParams || {}),
        ...(n.paramSpecs || {}),
      };

      const usedLocalNames = new Set<string>(portSet);
      const params: ProjectCanonicalParam[] = [];
      for (const [rawKey, rawVal] of Object.entries(n.params || {})) {
        if (typeof rawVal !== "number" || !Number.isFinite(rawVal)) continue;
        let candName = sanitizeEsmlIdent(rawKey, "p");
        if (portSet.has(candName)) candName = `p_${candName}`;
        const pName = sanitizeUniqueIdent(candName, usedLocalNames, "p");
        const rawUnit = mergedSpecs[rawKey]?.unit;
        const normUnit = normalizeUnit(rawUnit);
        const inferred = inferTypeFromUnit(normUnit);
        const validUnit = normUnit && inferred !== "Real" ? normUnit : undefined;
        params.push({
          name: pName,
          type: validUnit ? inferred : "Real",
          ...(validUnit ? { unit: validUnit } : {}),
          value: rawVal,
        });
      }

      let stateVar = "state";
      if (usedLocalNames.has(stateVar)) {
        stateVar = sanitizeUniqueIdent("_node_state", usedLocalNames, "_node_state");
      }

      const rawKindTail = n.kind.includes(":") ? n.kind.slice(n.kind.lastIndexOf(":") + 1) : n.kind;
      const baseKind = sanitizeEsmlIdent(rawKindTail, "Component");
      const sig = JSON.stringify({
        baseKind,
        params: params.map((p) => [p.name, p.type, p.unit ?? ""]),
        stateVar,
        portVars,
        anchoredPorts,
      });

      let model = modelBySig.get(sig);
      if (!model) {
        const modelName = sanitizeUniqueIdent(baseKind, usedModelNames, "Component");
        model = {
          name: modelName,
          params: params.map((p) => ({ ...p })),
          stateVar,
          stateInit: 1,
          portVars,
          anchoredPorts,
        };
        modelBySig.set(sig, model);
        models.push(model);
      }

      const overrides: Array<{ param: string; value: number; unit?: string }> = [];
      for (let i = 0; i < params.length; i += 1) {
        const cur = params[i];
        const def = model.params[i];
        if (def && cur.value !== def.value) {
          overrides.push({
            param: cur.name,
            value: cur.value,
            ...(cur.unit ? { unit: cur.unit } : {}),
          });
        }
      }

      instances.push({
        name: instName,
        model: model.name,
        x: Math.round(n.x),
        y: Math.round(n.y),
        stateVar: model.stateVar,
        isCanvasNode: true,
        overrides,
      });
    }

    return {
      ident,
      title,
      description,
      canvasW: Math.max(1200, maxX + 240),
      canvasH: Math.max(800, maxY + 240),
      models,
      instances,
      edges: activeEdges.map((e) => ({
        name: e.name,
        from: `${e.fromInst}.${e.fromPort}`,
        to: `${e.toInst}.${e.toPort}`,
        medium: e.medium,
      })),
    };
  }

  /**
   * 导出符合 ESML v3.0.1 语法规范的项目级文本源码（ESML-T），包含组件模型、系统实例、端口连线、
   * 3NF 画布坐标注解（`esml.ext.canvas`）与稳态校验任务。
   *
   * @param catalogByKind - 可选组件目录映射表（用于端口合法性校验与参数物理单位推导）。
   * @returns 完整可解析的 ESML v3.0.1 文本字符串。
   */
  toEsml(catalogByKind?: Record<string, CatalogEntryLike> | null): string {
    const plan = this.buildCanonicalPlan(catalogByKind);
    const lines: string[] = [
      `esml ${plan.ident} version "${ESML_SPEC_VERSION}"`,
      "",
      "meta {",
      `  title "${escapeEsmlString(plan.title)}"`,
      `  description "${escapeEsmlString(plan.description)}"`,
      "}",
      "",
      'ext "esml.ext.canvas" (tier=official, required=false)',
    ];

    for (const m of plan.models) {
      lines.push("", `model ${m.name} {`);
      for (const p of m.params) {
        const u = p.unit ? ` [${p.unit}]` : "";
        lines.push(`  param ${p.name} : ${p.type}${u} = ${formatNum(p.value)}`);
      }
      lines.push(`  var ${m.stateVar} : Real init ${formatNum(m.stateInit)}`);
      for (const pv of m.portVars) {
        lines.push(`  var ${pv} : Real init ${formatNum(m.stateInit)}`);
      }
      lines.push(`  eq eq_${m.stateVar} : ${m.stateVar} = ${formatNum(m.stateInit)}`);
      for (const ap of m.anchoredPorts) {
        lines.push(`  eq eq_${ap} : ${ap} = ${m.stateVar}`);
      }
      lines.push("}");
    }

    lines.push("", "system S {");
    for (const inst of plan.instances) {
      lines.push(`  inst ${inst.name} : ${inst.model}`);
    }
    for (const e of plan.edges) {
      lines.push(`  connect ${e.name} : ${e.from} -> ${e.to}`);
    }
    const canvasNodes = plan.instances.filter((inst) => inst.isCanvasNode);
    if (canvasNodes.length === 0 && plan.edges.length === 0) {
      lines.push(`  canvas (grid=24, w=${formatNum(plan.canvasW)}, h=${formatNum(plan.canvasH)}, theme=isa101Silent) {}`);
    } else {
      lines.push(`  canvas (grid=24, w=${formatNum(plan.canvasW)}, h=${formatNum(plan.canvasH)}, theme=isa101Silent) {`);
      for (const inst of canvasNodes) {
        lines.push(`    node ${inst.name} (x=${formatNum(inst.x)}, y=${formatNum(inst.y)})`);
      }
      for (const e of plan.edges) {
        lines.push(`    edge ${e.name} (medium=${e.medium})`);
      }
      lines.push("  }");
    }
    lines.push("}", "", "task lura_project_steady : steady (system=S) {");
    for (const inst of plan.instances) {
      for (const ovr of inst.overrides) {
        const u = ovr.unit ? ` [${ovr.unit}]` : "";
        lines.push(`  override ${inst.name}.${ovr.param} = ${formatNum(ovr.value)}${u}`);
      }
    }
    for (const inst of plan.instances) {
      lines.push(`  obs ${inst.name}.${inst.stateVar}`);
    }
    lines.push("}");
    return lines.join("\n") + "\n";
  }

  /**
   * 导出 100% 通过官方 Canonical W3C XSD 1.0 (`esml-v3-canonical.xsd`) 校验、并可直接通过社区运行库
   * `esml_public_check` 与 `esml_public_run` 的项目级 Canonical ESML v3.0.1 XML 文档。
   *
   * 严格遵循 `EsmlType` 容器顺序（`<metadata>` -> `<extensions>` -> `<models>` -> `<systems>` -> `<tasks>`），
   * 在 `<systems>/<system>` 中完整保留 `<instances>`、`<connections>` 与 `<canvas>` 3NF 布局注解，
   * 并附带 `<?esml-t-canonical ... ?>` 无损源码处理指令。
   *
   * @param catalogByKind - 可选组件目录映射表（用于端口合法性校验与参数物理单位推导）。
   * @returns 完整的 UTF-8 Canonical ESML v3.0.1 XML 字符串。
   */
  toXml(catalogByKind?: Record<string, CatalogEntryLike> | null): string {
    const plan = this.buildCanonicalPlan(catalogByKind);
    const canonicalEsml = this.toEsml(catalogByKind).trimEnd().replaceAll("?>", "? >");

    const xml: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<esml xmlns="${ESML_V3_NS}" schema="${ESML_V3_SCHEMA}" name="${escapeXml(plan.ident)}" version="${ESML_SPEC_VERSION}">`,
      "  <metadata>",
      `    <title>${escapeXml(plan.title)}</title>`,
      `    <description>${escapeXml(plan.description)}</description>`,
      "  </metadata>",
      "  <extensions>",
      '    <extension ns="esml.ext.canvas" tier="official" required="false"/>',
      "  </extensions>",
      "  <models>",
    ];

    for (const m of plan.models) {
      xml.push(`    <model name="${escapeXml(m.name)}">`);
      if (m.params.length > 0) {
        xml.push("      <parameters>");
        for (const p of m.params) {
          const u = p.unit ? ` unit="${escapeXml(p.unit)}"` : "";
          xml.push(
            `        <parameter name="${escapeXml(p.name)}" type="${p.type}" default="${formatNum(p.value)}"${u}/>`,
          );
        }
        xml.push("      </parameters>");
      }
      xml.push("      <variables>");
      xml.push(`        <variable name="${escapeXml(m.stateVar)}" type="Real" initial="${formatNum(m.stateInit)}"/>`);
      for (const pv of m.portVars) {
        xml.push(`        <variable name="${escapeXml(pv)}" type="Real" initial="${formatNum(m.stateInit)}"/>`);
      }
      xml.push("      </variables>");
      xml.push("      <equations>");
      xml.push(
        `        <equation name="eq_${escapeXml(m.stateVar)}">${escapeXml(m.stateVar)} = ${formatNum(m.stateInit)}</equation>`,
      );
      for (const ap of m.anchoredPorts) {
        xml.push(`        <equation name="eq_${escapeXml(ap)}">${escapeXml(ap)} = ${escapeXml(m.stateVar)}</equation>`);
      }
      xml.push("      </equations>");
      xml.push("    </model>");
    }

    xml.push("  </models>", "  <systems>", '    <system name="S">', "      <instances>");
    for (const inst of plan.instances) {
      xml.push(`        <instance name="${escapeXml(inst.name)}" model="${escapeXml(inst.model)}"/>`);
    }
    xml.push("      </instances>");

    if (plan.edges.length > 0) {
      xml.push("      <connections>");
      for (const e of plan.edges) {
        xml.push(
          `        <connection name="${escapeXml(e.name)}" from="${escapeXml(e.from)}" to="${escapeXml(e.to)}"/>`,
        );
      }
      xml.push("      </connections>");
    }

    const canvasNodes = plan.instances.filter((inst) => inst.isCanvasNode);
    if (canvasNodes.length === 0 && plan.edges.length === 0) {
      xml.push(
        `      <canvas grid="24" w="${formatNum(plan.canvasW)}" h="${formatNum(plan.canvasH)}" theme="isa101Silent"/>`,
      );
    } else {
      xml.push(
        `      <canvas grid="24" w="${formatNum(plan.canvasW)}" h="${formatNum(plan.canvasH)}" theme="isa101Silent">`,
      );
      for (const inst of canvasNodes) {
        xml.push(
          `        <node instance="${escapeXml(inst.name)}" x="${formatNum(inst.x)}" y="${formatNum(inst.y)}"/>`,
        );
      }
      for (const e of plan.edges) {
        xml.push(`        <edge connection="${escapeXml(e.name)}" medium="${escapeXml(e.medium)}"/>`);
      }
      xml.push("      </canvas>");
    }

    xml.push(
      "    </system>",
      "  </systems>",
      "  <tasks>",
      '    <task name="lura_project_steady" kind="steady" system="S">',
    );

    const overrideLines: string[] = [];
    for (const inst of plan.instances) {
      for (const ovr of inst.overrides) {
        const u = ovr.unit ? ` unit="${escapeXml(ovr.unit)}"` : "";
        overrideLines.push(
          `        <override path="${escapeXml(inst.name)}.${escapeXml(ovr.param)}" value="${formatNum(ovr.value)}"${u}/>`,
        );
      }
    }
    if (overrideLines.length > 0) {
      xml.push("      <overrides>", ...overrideLines, "      </overrides>");
    }

    xml.push("      <observables>");
    for (const inst of plan.instances) {
      xml.push(`        <observable path="${escapeXml(inst.name)}.${escapeXml(inst.stateVar)}"/>`);
    }
    xml.push(
      "      </observables>",
      "    </task>",
      "  </tasks>",
      `  <?esml-t-canonical\n${canonicalEsml}\n?>`,
      "</esml>",
    );
    return xml.join("\n") + "\n";
  }
}

export {
  LuraLibrary,
  mapDisciplineToStudioCategory,
  mapMediumToStudio,
  runJob,
  toStudioCatalogEntry,
  verifySha256,
} from "./library.ts";
export type {
  CatalogComponentSummary,
  LibraryCatalogCounts,
  LibraryCatalogData,
  LibraryComponent,
  LibraryLoadOptions,
  LibrarySearchFilter,
  LibraryTaskRef,
  LuraLibraryOptions,
  RunJobBackend,
  RunJobMode,
  RunJobOptions,
  StudioCatalogEntry,
  StudioCatalogParam,
  StudioCatalogPort,
  Visual3nfAlarmV2,
  Visual3nfBadgeSlot,
  Visual3nfBadgeV2,
  Visual3nfBindingV2,
  Visual3nfFileV2,
  Visual3nfParamV2,
  Visual3nfPortDir,
  Visual3nfPortKind,
  Visual3nfPortSide,
  Visual3nfPortV2,
  VisualVocabDisciplineEntry,
  VisualVocabDisplayUnitEntry,
  VisualVocabIconEntry,
  VisualVocabMediaEntry,
  VisualVocabV2,
} from "./library.ts";
