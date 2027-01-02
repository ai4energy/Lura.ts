/**
 * @ai4energy/lura 单文件 TypeScript 类型声明（由 Lura.ts/src/{index.ts,library.ts} 自动构建生成，请勿手动修改）。
 *
 * 零相对路径导入、零 `.ts` 扩展名导入：外部消费方在默认 tsconfig.json 下无需开启 `allowImportingTsExtensions`。
 * 维护团队：Ai4Energy · 数智能源研究组（西安交通大学 绿色氢电全国重点实验室 / 新能源科学技术与工程学院）
 *
 * @module @ai4energy/lura
 */

/**
 * Lura.ts SDK 当前发行版本号（与 `package.json` 保持单一真源一致）。
 */
export declare const LURA_VERSION: "0.1.0";

/**
 * Lura.ts 支持并生成的 ESML 语言规范版本号。
 */
export declare const ESML_SPEC_VERSION: "3.0.1";

/**
 * ESML v3.0 官方 XML 命名空间 URI。
 *
 * 所有通过 {@link Model.toXml}、{@link Project.toXml} 与 {@link Project.toLayoutJson} 导出的规范文档均强制携带该命名空间。
 */
export declare const ESML_V3_NS: "https://www.ai4energy.cn/esml/v3";

/**
 * ESML v3.0 官方 Canonical XSD 必填根属性 `schema` 取值（`"esml/v3"`）。
 */
export declare const ESML_V3_SCHEMA: "esml/v3";

/**
 * ESML v3.0.1 Canonical XSD (`SolverNameEnum`) 允许的求解器标识集合。
 */
export declare const CANONICAL_SOLVERS: readonly [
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
];

/**
 * ESML v3.0.1 Canonical XSD (`SolverNameEnum`) 求解器名称联合类型。
 */
export type EsmlSolverName = (typeof CANONICAL_SOLVERS)[number];

/**
 * 社区运行库内置的 6 种基础参考工质列表（与 `pylura`、`Lura.jl`、`Lura.m` 完全一致）。
 */
export declare const ALLOWED_FLUIDS: readonly ["water", "air", "co2", "r134a", "nh3", "ch4"];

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
export declare class LuraLibraryError extends Error {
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
  constructor(code: LuraLibErrorCode, message: string, details?: Record<string, unknown>);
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
 * 将常见工程单位写法（如 `"°C"`、`"℃"`、`"m3"`、`"kg/m3"`）规范化为 ESML v3.0.1 标准单位字符串。
 *
 * 与 `pylura` / `Lura.jl` / `Lura.m` 保持一致，避免将非 ASCII 符号透传至内核触发 `ESML-P000`。
 *
 * @param unit - 原始单位字符串（可选）。
 * @returns 规范化后的单位字符串；为空时返回 `undefined`。
 */
export declare function normalizeUnit(unit?: string): string | undefined;

/**
 * 根据 ESML 物理单位字符串推导对应的 Dim8 物理量类型名（自动先执行 {@link normalizeUnit} 规范化）。
 *
 * @param unit - 物理单位（如 `"MPa"`、`"degC"`、`"°C"`、`"deltaK"`、`"kJ/kg"`、`"kg/s"`）。
 * @returns 对应的 ESML 物理量类型；未提供或未收录时返回 `"Real"`。
 */
export declare function inferTypeFromUnit(unit?: string): EsmlPhysicalType;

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
export declare function propsExpr(prop: string, fluid: string, state: PropsStateOptions): string;

/**
 * 剥离观测量键中的 `m.` 默认实例前缀与尾部 `[unit]` 单位标注，生成跨语言一致的短键名。
 *
 * 例如 `"m.P_out [MPa]"` -> `"P_out"`，`"chiller.cap_ft [1]"` -> `"chiller.cap_ft"`。
 */
export declare function stripObservableKey(rawKey: string): string;

/**
 * 将求解器名称或常见别名（如 `"bdf"` -> `"fbdf"`、`"nlp"` -> `"pureNlp"`）规范化为 ESML v3.0.1 Canonical XSD
 * (`SolverNameEnum`) 认可的求解器标识。
 *
 * @param solver - 原始求解器名称或别名。
 * @returns 符合 `SolverNameEnum` 规范的求解器标识。
 * @throws 当求解器名称不在规范集合与别名表中时抛出 `Error`。
 */
export declare function normalizeSolverName(solver: string): EsmlSolverName;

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
export declare function resolveEsmlHost(explicitHost?: string): string;

/**
 * 将远端 `/v1/jobs` 返回的原始 JSON 载荷归一化为跨语言一致的 {@link SolveResult}。
 *
 * 自动填充：
 * - `backend: "remote"`；
 * - `values`（剥离 `m.` 前缀与 `[unit]` 后缀的规范键值表）；
 * - 顶层动态仿真轨迹 `time` / `series`（从 `details.trajectory` 或顶层提取）。
 */
export declare function normalizeSolveResult(raw: Record<string, unknown>, jobId?: string): SolveResult;

/**
 * 统一的远端 `/v1/jobs` 异步提交、状态轮询与结果获取执行器（供 {@link runRemoteEsml} 与 {@link runJob} 共用）。
 *
 * - 双发 `Authorization: Bearer` 与 `X-Ai4E-Key` 鉴权头，确保四语言 SDK 网关契约一致；
 * - 识别 `succeeded` / `completed` / `done` / `finished` 全部成功终态与 `failed` / `cancelled` / `timed_out` 失败终态；
 * - 对明文 `.esml` 与加密 `.esmlx` 均完整执行异步轮询状态机，杜绝 202 排队态误判成功。
 */
export declare function executeRemoteJobPayload(payload: Record<string, unknown>, options?: RemoteSolveOptions): Promise<SolveResult>;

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
export declare function runRemoteEsml(esmlSource: string, options?: RemoteSolveOptions): Promise<SolveResult>;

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
export declare class Model {
  /** 模型名称（导出 ESML 时会自动做标识符规范化）。 */
  readonly name: string;
  /** 模型绑定的默认远端求解服务基地址（可选）。 */
  readonly host?: string;
  /** 动态仿真默认时间单位（默认 `"s"`）。 */
  timeUnit: string;
  /** 已声明的常量参数清单。 */
  readonly params: ParamSpec[];
  /** 已声明的变量清单。 */
  readonly vars: VarSpec[];
  /** 已声明的等式方程与不等式约束表达式清单。 */
  readonly equations: string[];
  /** 附加挂载的自定义求解任务清单。 */
  readonly tasks: TaskSpec[];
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
  constructor(name?: string, opts?: ModelOptions);
  private assertFreshSymbol;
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
  param(name: string, value: number, unitOrOpts?: string | ParamOptions): this;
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
  var(name: string, init?: number, opts?: VarOptions): this;
  /**
   * 添加一条等式方程（`eq`）或不等式约束（含 `<=` / `>=` 时自动导出为 `con`）。
   *
   * @param expr - ESML 方程或约束表达式字符串。
   * @returns 当前模型实例，支持链式调用。
   */
  equation(expr: string): this;
  /**
   * 设置最小化优化目标（自动将默认任务模式推导为 `"optimize"`）。
   *
   * @param expr - 目标表达式字符串。
   * @returns 当前模型实例，支持链式调用。
   */
  minimize(expr: string): this;
  /**
   * 设置最大化优化目标（自动将默认任务模式推导为 `"optimize"`）。
   *
   * @param expr - 目标表达式字符串。
   * @returns 当前模型实例，支持链式调用。
   */
  maximize(expr: string): this;
  /**
   * 设置模型默认动态仿真时间区间（自动将默认任务模式推导为 `"simulate"`）。
   *
   * @param t0 - 起始时刻。
   * @param t1 - 终止时刻。
   * @param unit - 时间单位，默认 `"s"`。
   * @returns 当前模型实例，支持链式调用。
   */
  setTspan(t0: number, t1: number, unit?: string): this;
  /**
   * 附加一个命名求解任务（支持在同一模型上挂载多个稳态、仿真或优化任务）。
   *
   * @param spec - 自定义任务声明对象。
   * @returns 当前模型实例，支持链式调用。
   */
  task(spec: TaskSpec): this;
  /**
   * 根据当前是否声明优化目标、仿真时间区间或 `der(...)` 微分项，自动推导默认求解模式。
   *
   * @returns 推导得到的 {@link TaskKind}。
   */
  inferMode(): TaskKind;
  private extractReferencedVars;
  private planOptimization;
  private hasTypedUnit;
  private resolveObsEntry;
  /**
   * 导出符合 ESML v3.0.1 语法规范的纯物理文本源码（ESML-T）。
   *
   * - 带物理量纲变量的上下界自动生成同量纲 `_lb_val_*` / `_ub_val_*` 辅助参数，严格通过 Dim8 量纲检查；
   * - 优化模式自动执行缩减空间匹配与纯决策变量等式约束保护，杜绝违约假解。
   *
   * @returns 完整可解析的 ESML v3.0.1 文本字符串。
   */
  toEsml(): string;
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
  toXml(): string;
  /**
   * 导出加密模型包 `.esmlx`（工业商业版与旗舰求解内核专属功能，开源前端抛出 `[LURA-LIB-003]` 守卫异常）。
   *
   * @param _opts - 接收方公钥与有效期等预留参数。
   * @throws 始终抛出携带 `LURA-LIB-003` 的 {@link LuraLibraryError}。
   */
  toEsmlx(_opts?: EsmlxExportOptions): never;
  /**
   * 将当前模型导出为 ESML-T 并提交至远端 `/v1/jobs` 求解服务执行求解。
   *
   * @param opts - 远端求解配置；省略 `host` 时回退使用构造时传入的 `this.host` 或环境变量 `ESML_SERVER_URL`。
   * @returns 远端求解结果 {@link SolveResult}。
   */
  solve(opts?: RemoteSolveOptions): Promise<SolveResult>;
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

/**
 * 面向 ESML Studio / Vue / React 拖拉拽画布的 3NF 组件拓扑与独立布局模型。
 *
 * 与具体前端视图框架完全解耦，负责节点增删、基于组件目录的端口连线校验、
 * 强类型 3NF 布局 JSON（{@link Layout3nfJson}）导出，以及符合官方 Canonical XSD (`esml-v3-canonical.xsd`)
 * 的 ESML-T（{@link toEsml}）与 ESML v3.0.1 XML（{@link toXml}）导出。
 */
export declare class Project {
  /** 项目名称。 */
  name: string;
  /** 模板标识。 */
  templateId: string;
  /** 项目展示标题。 */
  title: string;
  /** 所属行业标签。 */
  industry: string;
  /** 当前画布中的节点列表。 */
  nodes: CanvasNode[];
  /** 当前画布中的连线列表。 */
  edges: CanvasEdge[];
  private _edgeSeq;
  /**
   * 创建一个画布拓扑项目实例。
   *
   * @param name - 项目名称，默认 `"StudioProject"`。
   * @param meta - 项目标题、模板与行业元信息。
   */
  constructor(name?: string, meta?: ProjectMeta);
  /**
   * 向画布添加一个设备/组件节点。
   *
   * @param node - 节点配置；`x` / `y` 坐标将自动四舍五入为像素整数。
   * @returns 当前项目实例，支持链式调用。
   * @throws 当 `node.id` 与已有节点冲突时抛出 `Error`。
   */
  addNode(node: CanvasNode): this;
  /**
   * 移除指定节点，并级联清理与其相连的全部边。
   *
   * @param nodeId - 要移除的节点标识。
   * @returns 当前项目实例，支持链式调用。
   */
  removeNode(nodeId: string): this;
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
  connect(from: string, to: string, medium?: string, catalogByKind?: Record<string, CatalogEntryLike> | null, opts?: { strict?: boolean }): this;
  /**
   * 按数组下标或边标识断开一条连线。
   *
   * @param edgeIndexOrId - 连线在 `edges` 中的索引（`number`）或边标识（`string`，如 `"edge_1"`）。
   * @returns 当前项目实例，支持链式调用。
   */
  disconnect(edgeIndexOrId: number | string): this;
  /**
   * 导出标准 3NF 独立布局 JSON（节点表、端口校验后的连线表、参数表、单位字典与图元视觉声明，与物理方程严格解耦）。
   *
   * @param catalogByKind - 可选组件目录映射表（可直接传入 `toStudioCatalogEntry` 产出的 `Record<string, StudioCatalogEntry>`）。
   * @returns 强类型 3NF 布局对象 {@link Layout3nfJson}。
   */
  toLayoutJson(catalogByKind?: Record<string, CatalogEntryLike> | null): Layout3nfJson;
  private buildCanonicalPlan;
  /**
   * 导出符合 ESML v3.0.1 语法规范的项目级文本源码（ESML-T），包含组件模型、系统实例、端口连线、
   * 3NF 画布坐标注解（`esml.ext.canvas`）与稳态校验任务。
   *
   * @param catalogByKind - 可选组件目录映射表（用于端口合法性校验与参数物理单位推导）。
   * @returns 完整可解析的 ESML v3.0.1 文本字符串。
   */
  toEsml(catalogByKind?: Record<string, CatalogEntryLike> | null): string;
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
  toXml(catalogByKind?: Record<string, CatalogEntryLike> | null): string;
}

// ==================== LuraLibrary & Studio 适配层 ====================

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
export declare function verifySha256(content: string | Uint8Array, expectedSha256: string, label?: string): Promise<string>;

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

/**
 * 将标准库原始工质词汇键映射为 ESML Studio 画布标准工质分类。
 *
 * 优先查 `visual-vocab.v2.json`（含 `aliases` 匹配），未命中时回退至内置映射表，最终默认 `"process"`。
 *
 * @param rawMedium - 标准库原始工质名（如 `"steam"`、`"sco2"`、`"broth"`）。
 * @param vocab - 可选受控视觉词汇表。
 * @returns Studio 画布工质键（如 `"water"`、`"co2"`、`"electric"`、`"chemical"`、`"bio"`、`"process"`）。
 */
export declare function mapMediumToStudio(rawMedium: string, vocab?: VisualVocabV2 | null): string;

/**
 * 将标准库学科分类映射为 ESML Studio 组件面板分类键。
 *
 * 优先查 `visual-vocab.v2.json`（含 `aliases` 匹配），未命中时回退至内置映射表，最终默认 `"power"`。
 *
 * @param discipline - 标准库学科名（如 `"hvac"`、`"electric"`、`"chemical"`）。
 * @param vocab - 可选受控视觉词汇表。
 * @returns Studio 面板分类键（如 `"heatpump"`、`"grid"`、`"power"`）。
 */
export declare function mapDisciplineToStudioCategory(discipline: string, vocab?: VisualVocabV2 | null): string;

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
export declare function toStudioCatalogEntry(comp: LibraryComponent, vocabOverride?: VisualVocabV2 | null): StudioCatalogEntry;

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
export declare function runJob(comp: LibraryComponent, opts?: RunJobOptions): Promise<SolveResult>;

/**
 * 浏览器 / Node 通用 ESML v3.0.1 标准组件库加载器。
 *
 * 从自托管 HTTP 基地址（默认 `"/library"`）或自定义 `fetchFn` 按需加载 `catalog.json`、
 * `schemas/visual-vocab.v2.json`、各域 `visual-3nf.json` 与组件 `.esml` / `.esml.xml` 真源，
 * 并在实例内自动缓存目录索引与视觉词汇，减少重复网络开销。
 */
export declare class LuraLibrary {
  /** 标准库资源根地址（已去除末尾斜杠，默认 `"/library"`）。 */
  readonly baseUrl: string;
  private readonly fetchFn;
  private catalogCache;
  private vocabCache;
  private readonly domainVisualCache;
  /**
   * 创建标准组件库加载器实例。
   *
   * @param baseUrl - 自托管标准库 HTTP 基地址，默认 `"/library"`。
   * @param opts - 可选自定义 `fetchFn` 注入配置。
   */
  constructor(baseUrl?: string, opts?: LuraLibraryOptions);
  private urlFor;
  private safeFetch;
  private fetchJson;
  private fetchText;
  /**
   * 加载并缓存标准库根索引 `catalog.json`（校验基本索引完整性，损坏时抛出 `[LURA-LIB-004]`）。
   *
   * @returns 标准库目录数据 {@link LibraryCatalogData}。
   * @throws 资源缺失或 HTTP 异常时抛出 `[LURA-LIB-001]`，索引结构损坏时抛出 `[LURA-LIB-004]`。
   */
  loadCatalog(): Promise<LibraryCatalogData>;
  /**
   * 加载并缓存受控视觉词汇表 `schemas/visual-vocab.v2.json`（若未部署则优雅回退为 `null`）。
   *
   * @returns 视觉词汇表对象或 `null`。
   */
  loadVocab(): Promise<VisualVocabV2 | null>;
  /**
   * 按标准库域加载并缓存 `<domain>/visual-3nf.json`（若该域未配置视觉文件则返回 `null`）。
   *
   * @param domain - 标准库域目录名（如 `"06-buildings-hvac"`）。
   * @returns 域级 3NF v2 视觉绑定文档或 `null`。
   */
  loadDomainVisual(domain: string): Promise<Visual3nfFileV2 | null>;
  /**
   * 按中英文关键词及学科/层级/域过滤条件检索标准库组件。
   *
   * 会并行预加载涉及域的 `visual-3nf.json`，以支持按中文 `display_name` 与 `short_desc` 全文检索。
   *
   * @param query - 检索关键词（留空则返回过滤条件下的全部组件）。
   * @param filter - 学科、层级或域过滤条件。
   * @returns 补齐中文展示信息后的匹配组件摘要列表。
   */
  search(query?: string, filter?: LibrarySearchFilter): Promise<CatalogComponentSummary[]>;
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
  load(componentId: string, opts?: LibraryLoadOptions): Promise<LibraryComponent>;
}
