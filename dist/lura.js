// 由 Lura.ts/src/{index.ts,library.ts} 自动构建生成（浏览器与 Node.js 原生 ESM），请勿手动修改。
export const LURA_VERSION = "0.1.0";
export const ESML_SPEC_VERSION = "3.0.1";
export const ESML_V3_NS = "https://www.ai4energy.cn/esml/v3";
export const ESML_V3_SCHEMA = "esml/v3";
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
    "highs"
];
export const ALLOWED_FLUIDS = [
    "water",
    "air",
    "co2",
    "r134a",
    "nh3",
    "ch4"
];
export class LuraLibraryError extends Error {
    code;
    details;
    constructor(code, message, details){
        const full = message.startsWith(`[${code}]`) ? message : `[${code}] ${message}`;
        super(full);
        this.name = "LuraLibraryError";
        this.code = code;
        this.details = details;
    }
}
const UNIT_ALIASES = {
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
    ka: "kA"
};
const WORD_UNIT_ALIASES = {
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
    litre: "L"
};
const UNIT_TYPE_MAP = {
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
    "CUR/MWh": "EnergyPrice"
};
const PROP_NAME_ALIASES = {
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
    specific_volume: "specific_volume"
};
export function normalizeUnit(unit) {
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
export function inferTypeFromUnit(unit) {
    const norm = normalizeUnit(unit);
    if (!norm) return "Real";
    return UNIT_TYPE_MAP[norm] ?? "Real";
}
export function propsExpr(prop, fluid, state) {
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
    const fmtArg = (v, label)=>{
        if (typeof v === "number") return formatNum(v);
        const s = String(v ?? "").trim();
        if (!s) throw new Error(`propsExpr 缺少状态参数 ${label}`);
        return s;
    };
    const tArg = fmtArg(state.T, "T");
    if (hasP) {
        const pArg = fmtArg(state.p, "p");
        return `props.tp_${fluidKey}_${canonicalProp}(${tArg}, ${pArg})`;
    }
    const xArg = fmtArg(state.x, "x");
    return `props.tx_${fluidKey}_${canonicalProp}(${tArg}, ${xArg})`;
}
export function stripObservableKey(rawKey) {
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
const CANONICAL_SOLVER_ALIASES = {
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
    highs: "highs"
};
const CANVAS_MEDIUM_MAP = {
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
    control: "signal"
};
const VALID_DURATION_UNITS = new Set([
    "ns",
    "us",
    "ms",
    "s",
    "min",
    "h",
    "d"
]);
export function normalizeSolverName(solver) {
    const key = String(solver ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
    const matched = CANONICAL_SOLVER_ALIASES[key];
    if (!matched) {
        throw new Error(`非法 ESML 求解器名称："${String(solver)}"（合法 Canonical SolverNameEnum：${CANONICAL_SOLVERS.join(", ")}）`);
    }
    return matched;
}
function normalizeDurationUnit(unit) {
    const norm = normalizeUnit(unit) || "s";
    return VALID_DURATION_UNITS.has(norm) ? norm : "s";
}
function mapToCanvasMedium(raw) {
    const key = String(raw ?? "").trim().toLowerCase();
    if (!key) return "signal";
    return CANVAS_MEDIUM_MAP[key] ?? "signal";
}
function escapeXml(s) {
    return String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
function escapeEsmlString(s) {
    return String(s ?? "").replaceAll("\\", "\\\\").replaceAll('"', '\\"').replace(/\r?\n/g, " ");
}
function sanitizeEsmlIdent(raw, fallback = "LuraModel") {
    const cleaned = String(raw || "").trim().replace(/[^a-zA-Z0-9_]/g, "_").replace(/^(\d)/, "m_$1");
    return cleaned || fallback;
}
function sanitizeUniqueIdent(raw, used, fallback = "item") {
    const base = sanitizeEsmlIdent(raw, fallback);
    if (!used.has(base)) {
        used.add(base);
        return base;
    }
    let idx = 2;
    while(used.has(`${base}_${idx}`))idx += 1;
    const unique = `${base}_${idx}`;
    used.add(unique);
    return unique;
}
function formatNum(v) {
    if (typeof v !== "number" || !Number.isFinite(v)) {
        throw new Error(`非法数值参数：${String(v)}`);
    }
    const s = String(v);
    return s.includes(".") || s.includes("e") || s.includes("E") ? s : `${s}.0`;
}
export function resolveEsmlHost(explicitHost) {
    const envObj = globalThis.process?.env;
    const raw = (explicitHost || envObj?.ESML_SERVER_URL || "").trim();
    if (!raw) {
        throw new Error("启用 remote 远端求解时必须传入 host 或设置环境变量 ESML_SERVER_URL（例如 https://solve.ai4energy.cn）；ESML_SERVER_URL 仅用于远端求解，不用于下载运行库或标准库。");
    }
    if (!raw.startsWith("http://") && !raw.startsWith("https://")) {
        throw new Error(`远端 ESML 服务地址必须以 http:// 或 https:// 开头：${raw}`);
    }
    return raw.replace(/\/+$/, "");
}
const TERMINAL_SUCCESS_STATUSES = new Set([
    "succeeded",
    "completed",
    "done",
    "finished"
]);
const TERMINAL_FAILURE_STATUSES = new Set([
    "failed",
    "cancelled",
    "timed_out",
    "error"
]);
function makeTimeoutError(timeoutMs) {
    const err = new Error(`ESML 求解请求超时（>${timeoutMs} ms），请检查服务负载或模型规模`);
    err.name = "TimeoutError";
    err.code = "ESML_TIMEOUT";
    return err;
}
function extractNetworkCause(err) {
    if (!(err instanceof Error)) {
        return String(err);
    }
    const cause = err.cause;
    if (cause instanceof Error) {
        const causeCode = cause.code;
        const codeStr = typeof causeCode === "string" && causeCode ? causeCode : "";
        const agg = cause;
        const aggMsg = !cause.message && Array.isArray(agg.errors) && agg.errors.length > 0 ? agg.errors.map((e)=>e instanceof Error ? e.message || String(e.code ?? e) : String(e)).filter(Boolean).join("; ") : cause.message;
        const detail = aggMsg || codeStr || cause.name;
        return detail && detail !== err.message ? `${err.message} (${detail})` : err.message;
    }
    return err.message || err.name;
}
function makeRemoteNetworkError(err, url, base, hasApiKey) {
    const reason = extractNetworkCause(err);
    const apiKeyHint = hasApiKey ? "2) 确认已配置的 ESML_API_KEY 有效且具备目标服务访问权限；" : "2) 确认已配置环境变量 ESML_API_KEY（或传入 apiKey 选项，当前未检测到密钥）；";
    const wrapped = new Error(`无法连接远端 ESML 求解服务（${url}）：${reason}。\n` + `排查指引：\n` + `  1) 检查 ESML_SERVER_URL（当前目标：${base}）服务是否已启动且网络可达（若访问本地或内网服务，请先清理 http_proxy / https_proxy 环境变量）；\n` + `  ${apiKeyHint}\n` + `  3) 若需在离线或本地环境跑通建模与求解闭环，可参考 examples/01_node_model_xml_and_remote.ts 中的本地桥接/模拟服务启动方式，或先调用 m.toEsml() / m.toXml() 导出规范模型。`, {
        cause: err
    });
    wrapped.code = "ESML_NETWORK_ERROR";
    wrapped.url = url;
    return wrapped;
}
async function fetchWithTimeout(fetchImpl, url, init, timeoutMs, externalSignal, remoteContext) {
    const ctrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(()=>{
        timedOut = true;
        ctrl.abort();
    }, Math.max(50, timeoutMs));
    const onAbort = ()=>ctrl.abort();
    if (externalSignal) {
        if (externalSignal.aborted) {
            clearTimeout(timer);
            throw new DOMException("请求已取消", "AbortError");
        }
        externalSignal.addEventListener("abort", onAbort, {
            once: true
        });
    }
    try {
        return await fetchImpl(url, {
            ...init,
            signal: ctrl.signal
        });
    } catch (err) {
        if (timedOut && !externalSignal?.aborted) {
            throw makeTimeoutError(timeoutMs);
        }
        if (externalSignal?.aborted || err instanceof DOMException && err.name === "AbortError" || err instanceof Error && err.name === "AbortError" || err instanceof LuraLibraryError || err instanceof Error && err.name === "TimeoutError" && err.code === "ESML_TIMEOUT") {
            throw err;
        }
        if (remoteContext) {
            throw makeRemoteNetworkError(err, url, remoteContext.base, remoteContext.hasApiKey);
        }
        throw err;
    } finally{
        clearTimeout(timer);
        if (externalSignal) externalSignal.removeEventListener("abort", onAbort);
    }
}
function toNumberArray(val) {
    if (!Array.isArray(val)) return undefined;
    const out = [];
    for (const item of val){
        if (typeof item !== "number" || !Number.isFinite(item)) return undefined;
        out.push(item);
    }
    return out;
}
export function normalizeSolveResult(raw, jobId) {
    const inner = typeof raw.result === "object" && raw.result !== null ? raw.result : raw;
    const obsRaw = inner.observables ?? {};
    const observables = {};
    const values = {};
    for (const [k, v] of Object.entries(obsRaw)){
        if (typeof v === "number") {
            observables[k] = v;
            values[stripObservableKey(k)] = v;
        }
    }
    const details = typeof inner.details === "object" && inner.details !== null ? inner.details : {};
    const traj = typeof details.trajectory === "object" && details.trajectory !== null ? details.trajectory : null;
    const time = toNumberArray(inner.time) ?? toNumberArray(traj?.t) ?? toNumberArray(traj?.time);
    const rawSeriesObj = typeof inner.series === "object" && inner.series !== null ? inner.series : typeof traj?.series === "object" && traj?.series !== null ? traj.series : null;
    let series;
    if (rawSeriesObj) {
        const built = {};
        for (const [k, arrVal] of Object.entries(rawSeriesObj)){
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
    const resolvedJobId = jobId || (typeof raw.job_id === "string" && raw.job_id ? raw.job_id : undefined);
    return {
        ok: true,
        backend: "remote",
        ...resolvedJobId ? {
            jobId: resolvedJobId
        } : {},
        values,
        observables,
        objective: typeof inner.objective === "number" ? inner.objective : null,
        ...time ? {
            time
        } : {},
        ...series ? {
            series
        } : {},
        details,
        raw
    };
}
export async function executeRemoteJobPayload(payload, options = {}) {
    const base = resolveEsmlHost(options.host);
    const envObj = globalThis.process?.env;
    const apiKey = String(options.apiKey ?? envObj?.ESML_API_KEY ?? "").trim();
    const timeoutMs = options.timeoutMs ?? 30_000;
    const signal = options.signal;
    const fetchImpl = options.fetchFn ?? ((input, init)=>globalThis.fetch(input, init));
    const headers = {
        "Content-Type": "application/json",
        Accept: "application/json"
    };
    if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
        headers["X-Ai4E-Key"] = apiKey;
    }
    const remoteCtx = {
        base,
        hasApiKey: Boolean(apiKey)
    };
    const deadline = Date.now() + timeoutMs;
    const subResp = await fetchWithTimeout(fetchImpl, `${base}/v1/jobs`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
    }, timeoutMs, signal, remoteCtx);
    if (!subResp.ok) {
        const txt = await subResp.text().catch(()=>"");
        const authTip = subResp.status === 401 || subResp.status === 403 ? "（请确认已正确配置 ESML_API_KEY 或 apiKey 选项）" : "";
        throw new Error(`ESML 求解服务提交失败 HTTP ${subResp.status}${authTip}: ${txt}`);
    }
    const sub = await subResp.json();
    const subStatus = String(sub.status ?? "").trim().toLowerCase();
    if (sub.ok === true && ![
        "queued",
        "pending",
        "running"
    ].includes(subStatus) && (sub.observables !== undefined || sub.result !== undefined)) {
        return normalizeSolveResult(sub, typeof sub.job_id === "string" ? sub.job_id : undefined);
    }
    const jobId = String(sub.job_id ?? sub.id ?? "");
    if (!jobId) throw new Error("ESML 求解服务未返回 job_id");
    let finalStatus = subStatus;
    if (!TERMINAL_SUCCESS_STATUSES.has(finalStatus) && !TERMINAL_FAILURE_STATUSES.has(finalStatus)) {
        while(true){
            if (signal?.aborted) throw new DOMException("请求已取消", "AbortError");
            const remain = deadline - Date.now();
            if (remain <= 0) {
                throw makeTimeoutError(timeoutMs);
            }
            const stResp = await fetchWithTimeout(fetchImpl, `${base}/v1/jobs/${encodeURIComponent(jobId)}`, {
                headers
            }, remain, signal, remoteCtx);
            if (!stResp.ok) {
                const txt = await stResp.text().catch(()=>"");
                throw new Error(`查询求解任务状态失败 HTTP ${stResp.status}: ${txt}`);
            }
            const st = await stResp.json();
            finalStatus = String(st.status ?? "").trim().toLowerCase();
            if (TERMINAL_SUCCESS_STATUSES.has(finalStatus) || TERMINAL_FAILURE_STATUSES.has(finalStatus)) {
                break;
            }
            if (Date.now() > deadline) {
                throw makeTimeoutError(timeoutMs);
            }
            await new Promise((r)=>setTimeout(r, 120));
        }
    }
    const remainForRes = deadline - Date.now();
    if (remainForRes <= 0) {
        throw makeTimeoutError(timeoutMs);
    }
    const resResp = await fetchWithTimeout(fetchImpl, `${base}/v1/jobs/${encodeURIComponent(jobId)}/result`, {
        headers
    }, remainForRes, signal, remoteCtx);
    if (!resResp.ok) {
        const txt = await resResp.text().catch(()=>"");
        if (TERMINAL_FAILURE_STATUSES.has(finalStatus)) {
            throw new Error(`ESML 远端任务终止（status=${finalStatus}），获取结果失败 HTTP ${resResp.status}: ${txt}`);
        }
        throw new Error(`获取求解结果失败 HTTP ${resResp.status}: ${txt}`);
    }
    const raw = await resResp.json();
    const ok = Boolean(raw.ok);
    if (!ok) {
        throw new Error(`ESML 求解失败：${String(raw.error ?? raw.message ?? JSON.stringify(raw))}`);
    }
    return normalizeSolveResult(raw, jobId);
}
export async function runRemoteEsml(esmlSource, options = {}) {
    return executeRemoteJobPayload({
        source_esml: esmlSource,
        filename: options.filename || "studio_model.esml",
        ...options.task ? {
            task: options.task
        } : {}
    }, options);
}
export class Model {
    name;
    host;
    timeUnit;
    params = [];
    vars = [];
    equations = [];
    tasks = [];
    objective;
    tspan;
    constructor(name = "LuraModel", opts = {}){
        this.name = name;
        this.host = opts.host;
        this.timeUnit = normalizeUnit(opts.timeUnit) || "s";
    }
    assertFreshSymbol(rawName, kindLabel) {
        const clean = String(rawName ?? "").trim();
        if (!clean || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(clean)) {
            throw new Error(`非法${kindLabel}标识符："${String(rawName)}"（须以字母或下划线开头，仅含字母/数字/下划线）`);
        }
        if (this.params.some((p)=>p.name === clean) || this.vars.some((v)=>v.name === clean)) {
            throw new Error(`重复声明符号名："${clean}"（同一模型内参数与变量名必须唯一）`);
        }
        return clean;
    }
    param(name, value, unitOrOpts) {
        const cleanName = this.assertFreshSymbol(name, "参数");
        const numVal = Number(value);
        if (!Number.isFinite(numVal)) {
            throw new Error(`参数 "${cleanName}" 数值必须为有限实数：${String(value)}`);
        }
        const rawUnit = typeof unitOrOpts === "string" ? unitOrOpts : unitOrOpts?.unit;
        const unit = normalizeUnit(rawUnit);
        this.params.push({
            name: cleanName,
            value: numVal,
            unit
        });
        return this;
    }
    var(name, init = 0, opts = {}) {
        const cleanName = this.assertFreshSymbol(name, "变量");
        const numInit = Number(init);
        if (!Number.isFinite(numInit)) {
            throw new Error(`变量 "${cleanName}" 初值必须为有限实数：${String(init)}`);
        }
        let lb;
        let ub;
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
            ...lb !== undefined ? {
                lb
            } : {},
            ...ub !== undefined ? {
                ub
            } : {},
            ...unit !== undefined ? {
                unit
            } : {},
            ...opts.decision !== undefined ? {
                decision: opts.decision
            } : {},
            ...opts.observable !== undefined ? {
                observable: opts.observable
            } : {}
        });
        return this;
    }
    equation(expr) {
        const clean = String(expr ?? "").trim();
        if (!clean) {
            throw new Error("方程表达式不能为空");
        }
        this.equations.push(clean);
        return this;
    }
    minimize(expr) {
        this.objective = {
            sense: "min",
            expr: String(expr).trim()
        };
        return this;
    }
    maximize(expr) {
        this.objective = {
            sense: "max",
            expr: String(expr).trim()
        };
        return this;
    }
    setTspan(t0, t1, unit = "s") {
        const n0 = Number(t0);
        const n1 = Number(t1);
        if (!Number.isFinite(n0) || !Number.isFinite(n1) || n1 < n0) {
            throw new Error(`非法仿真时间区间 tspan：[${String(t0)}, ${String(t1)}]`);
        }
        this.tspan = [
            n0,
            n1
        ];
        this.timeUnit = normalizeUnit(unit) || "s";
        return this;
    }
    task(spec) {
        this.tasks.push(spec);
        return this;
    }
    inferMode() {
        if (this.objective) return "optimize";
        if (this.tspan || this.equations.some((e)=>e.includes("der("))) return "simulate";
        return "steady";
    }
    extractReferencedVars(expr, varIndex) {
        const seen = new Set();
        const out = [];
        const re = /(?<![.\w])([A-Za-z_][A-Za-z0-9_]*)/g;
        let m;
        while((m = re.exec(expr)) !== null){
            const idx = varIndex.get(m[1]);
            if (idx !== undefined && !seen.has(idx)) {
                seen.add(idx);
                out.push(idx);
            }
        }
        return out;
    }
    planOptimization(mode) {
        const decisionVars = new Set();
        const constraintEqIndices = new Set();
        if (mode !== "optimize") {
            return {
                decisionVars,
                constraintEqIndices
            };
        }
        const varIndex = new Map(this.vars.map((v, i)=>[
                v.name,
                i
            ]));
        const hasExplicit = this.vars.some((v)=>v.decision !== undefined);
        if (hasExplicit) {
            for (const v of this.vars){
                if (v.decision === true) decisionVars.add(v.name);
            }
            this.equations.forEach((eq, idx)=>{
                if (eq.includes("<=") || eq.includes(">=")) return;
                const refs = this.extractReferencedVars(eq, varIndex);
                if (refs.length > 0 && refs.every((vi)=>decisionVars.has(this.vars[vi].name))) {
                    constraintEqIndices.add(idx);
                }
            });
            return {
                decisionVars,
                constraintEqIndices
            };
        }
        const nVars = this.vars.length;
        if (nVars <= 1) {
            for (const v of this.vars)decisionVars.add(v.name);
            this.equations.forEach((eq, idx)=>{
                if (!eq.includes("<=") && !eq.includes(">=")) constraintEqIndices.add(idx);
            });
            return {
                decisionVars,
                constraintEqIndices
            };
        }
        const eqIndices = [];
        const adj = new Map();
        this.equations.forEach((eq, ei)=>{
            if (eq.includes("<=") || eq.includes(">=") || eq.includes("der(")) return;
            const refs = this.extractReferencedVars(eq, varIndex);
            if (refs.length === 0) return;
            eqIndices.push(ei);
            const eqPos = eq.indexOf("=");
            const lhsBare = eqPos > 0 ? eq.slice(0, eqPos).trim() : "";
            const rhsBare = eqPos > 0 ? eq.slice(eqPos + 1).trim() : "";
            const cands = [
                ...refs
            ].sort((a, b)=>{
                const va = this.vars[a];
                const vb = this.vars[b];
                const score = (v, vi)=>{
                    const isExplicitDef = (v.name === lhsBare || v.name === rhsBare) && v.lb === undefined && v.ub === undefined;
                    if (isExplicitDef) return [
                        0,
                        0,
                        vi
                    ];
                    if (v.lb === undefined && v.ub === undefined) return [
                        1,
                        0,
                        vi
                    ];
                    const span = v.lb !== undefined && v.ub !== undefined ? -(v.ub - v.lb) : Number.NEGATIVE_INFINITY;
                    return [
                        2,
                        span,
                        -vi
                    ];
                };
                const sa = score(va, a);
                const sb = score(vb, b);
                if (sa[0] !== sb[0]) return sa[0] - sb[0];
                if (sa[1] !== sb[1]) return sa[1] - sb[1];
                return sa[2] - sb[2];
            });
            adj.set(ei, cands);
        });
        eqIndices.sort((a, b)=>{
            const la = adj.get(a)?.length ?? 0;
            const lb = adj.get(b)?.length ?? 0;
            return la !== lb ? la - lb : a - b;
        });
        const matchVarToEq = new Map();
        const augment = (ei, visited)=>{
            for (const vi of adj.get(ei) ?? []){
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
        for (const ei of eqIndices){
            if (matchVarToEq.size >= maxState) break;
            augment(ei, new Set());
        }
        const stateVarIndices = new Set(matchVarToEq.keys());
        const matchedEqIndices = new Set(matchVarToEq.values());
        this.vars.forEach((v, vi)=>{
            if (!stateVarIndices.has(vi)) {
                decisionVars.add(v.name);
            }
        });
        this.equations.forEach((eq, ei)=>{
            if (eq.includes("<=") || eq.includes(">=")) return;
            if (matchedEqIndices.has(ei)) return;
            const refs = this.extractReferencedVars(eq, varIndex);
            if (refs.length > 0 && refs.every((vi)=>decisionVars.has(this.vars[vi].name))) {
                constraintEqIndices.add(ei);
            }
        });
        return {
            decisionVars,
            constraintEqIndices
        };
    }
    hasTypedUnit(v) {
        return Boolean(v.unit && inferTypeFromUnit(v.unit) !== "Real");
    }
    resolveObsEntry(rawObs, varByName) {
        const trimmed = String(rawObs).trim();
        const bracketMatch = /^(.+?)\s*\[([^\]]+)\]$/.exec(trimmed);
        if (bracketMatch) {
            const rawPath = bracketMatch[1].trim();
            const pathPart = rawPath.startsWith("m.") ? rawPath : `m.${rawPath}`;
            const unit = normalizeUnit(bracketMatch[2]);
            return {
                path: pathPart,
                ...unit ? {
                    unit
                } : {}
            };
        }
        const pathPart = trimmed.startsWith("m.") ? trimmed : `m.${trimmed}`;
        const bare = trimmed.startsWith("m.") ? trimmed.slice(2) : trimmed;
        const matched = varByName.get(bare);
        return {
            path: pathPart,
            ...matched?.unit ? {
                unit: matched.unit
            } : {}
        };
    }
    toEsml() {
        const mode = this.inferMode();
        const { decisionVars, constraintEqIndices } = this.planOptimization(mode);
        const varByName = new Map(this.vars.map((v)=>[
                v.name,
                v
            ]));
        const ident = sanitizeEsmlIdent(this.name, "LuraModel");
        const modelName = `${ident}Model`;
        const lines = [
            `esml ${ident} version "${ESML_SPEC_VERSION}"`,
            "",
            `model ${modelName} {`
        ];
        for (const p of this.params){
            const ty = inferTypeFromUnit(p.unit);
            const u = p.unit ? ` [${p.unit}]` : "";
            lines.push(`  param ${p.name} : ${ty}${u} = ${formatNum(p.value)}`);
        }
        for (const v of this.vars){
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
        for (const v of this.vars){
            const ty = inferTypeFromUnit(v.unit);
            const u = v.unit ? ` [${v.unit}]` : "";
            const prefix = decisionVars.has(v.name) ? "decision var" : "var";
            lines.push(`  ${prefix} ${v.name} : ${ty}${u} init ${formatNum(v.init)}`);
        }
        for (const v of this.vars){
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
        this.equations.forEach((eq, idx)=>{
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
        for (const v of this.vars){
            if (v.observable === false) continue;
            const u = v.unit ? ` [${v.unit}]` : "";
            lines.push(`  obs m.${v.name}${u}`);
        }
        lines.push("}");
        for (const tk of this.tasks){
            const tkName = sanitizeEsmlIdent(tk.name, "task");
            lines.push("", `task ${tkName} : ${tk.kind} (system=S) {`);
            if (tk.tspan) {
                const tu = normalizeDurationUnit(tk.timeUnit || this.timeUnit);
                lines.push(`  tspan ${formatNum(tk.tspan[0])}${tu} .. ${formatNum(tk.tspan[1])}${tu}`);
            }
            const selects = tk.select && tk.select.length > 0 ? tk.select : tk.kind === "optimize" && this.objective ? [
                "obj1"
            ] : [];
            for (const s of selects)lines.push(`  select ${s.startsWith("m.") ? s : `m.${s}`}`);
            if (tk.solver && tk.solver.trim()) {
                lines.push(`  solver ${normalizeSolverName(tk.solver)}`);
            }
            const obsList = tk.obs?.length ? tk.obs : this.vars.filter((v)=>v.observable !== false).map((v)=>v.name);
            for (const o of obsList){
                const resolved = this.resolveObsEntry(o, varByName);
                const u = resolved.unit ? ` [${resolved.unit}]` : "";
                lines.push(`  obs ${resolved.path}${u}`);
            }
            lines.push("}");
        }
        return lines.join("\n") + "\n";
    }
    toXml() {
        const mode = this.inferMode();
        const { decisionVars, constraintEqIndices } = this.planOptimization(mode);
        const varByName = new Map(this.vars.map((v)=>[
                v.name,
                v
            ]));
        const ident = sanitizeEsmlIdent(this.name, "LuraModel");
        const modelName = `${ident}Model`;
        const canonicalEsml = this.toEsml().trimEnd().replaceAll("?>", "? >");
        const paramLines = [];
        for (const p of this.params){
            const u = p.unit ? ` unit="${escapeXml(p.unit)}"` : "";
            paramLines.push(`        <parameter name="${escapeXml(p.name)}" type="${inferTypeFromUnit(p.unit)}" default="${formatNum(p.value)}"${u}/>`);
        }
        for (const v of this.vars){
            if (!this.hasTypedUnit(v)) continue;
            const ty = inferTypeFromUnit(v.unit);
            const u = ` unit="${escapeXml(v.unit)}"`;
            if (v.lb !== undefined) {
                paramLines.push(`        <parameter name="_lb_val_${escapeXml(v.name)}" type="${ty}" default="${formatNum(v.lb)}"${u}/>`);
            }
            if (v.ub !== undefined) {
                paramLines.push(`        <parameter name="_ub_val_${escapeXml(v.name)}" type="${ty}" default="${formatNum(v.ub)}"${u}/>`);
            }
        }
        const varLines = [];
        for (const v of this.vars){
            const role = decisionVars.has(v.name) ? ' decision="true"' : "";
            const u = v.unit ? ` unit="${escapeXml(v.unit)}"` : "";
            varLines.push(`        <variable name="${escapeXml(v.name)}" type="${inferTypeFromUnit(v.unit)}"${role}${u} initial="${formatNum(v.init)}"/>`);
        }
        if (this.objective) {
            varLines.push('        <variable name="obj_expr_1" type="Real" initial="0.0"/>');
        }
        const eqLines = [];
        const conLines = [];
        for (const v of this.vars){
            const typed = this.hasTypedUnit(v);
            if (v.lb !== undefined) {
                const rhs = typed ? `_lb_val_${v.name}` : formatNum(v.lb);
                conLines.push(`        <constraint name="_lb_${escapeXml(v.name)}">${escapeXml(v.name)} &gt;= ${escapeXml(rhs)}</constraint>`);
            }
            if (v.ub !== undefined) {
                const rhs = typed ? `_ub_val_${v.name}` : formatNum(v.ub);
                conLines.push(`        <constraint name="_ub_${escapeXml(v.name)}">${escapeXml(v.name)} &lt;= ${escapeXml(rhs)}</constraint>`);
            }
        }
        this.equations.forEach((eq, idx)=>{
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
        const xml = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            `<esml xmlns="${ESML_V3_NS}" schema="${ESML_V3_SCHEMA}" name="${escapeXml(ident)}" version="${ESML_SPEC_VERSION}">`,
            "  <models>",
            `    <model name="${escapeXml(modelName)}">`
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
            xml.push("      <objectives>", `        <objective name="obj1" sense="${escapeXml(this.objective.sense)}">obj_expr_1</objective>`, "      </objectives>");
        }
        xml.push("    </model>", "  </models>", "  <systems>", '    <system name="S">', "      <instances>", `        <instance name="m" model="${escapeXml(modelName)}"/>`, "      </instances>", "    </system>", "  </systems>", "  <tasks>", `    <task name="lura_${mode}" kind="${mode}" system="S">`);
        if (mode === "simulate" && this.tspan) {
            const tu = normalizeDurationUnit(this.timeUnit);
            xml.push(`      <tspan start="${formatNum(this.tspan[0])}${escapeXml(tu)}" end="${formatNum(this.tspan[1])}${escapeXml(tu)}"/>`);
        }
        if (this.objective) {
            xml.push('      <selectObjective path="m.obj1"/>');
        }
        const defaultObsLines = [];
        for (const v of this.vars){
            if (v.observable === false) continue;
            const u = v.unit ? ` unit="${escapeXml(v.unit)}"` : "";
            defaultObsLines.push(`        <observable path="m.${escapeXml(v.name)}"${u}/>`);
        }
        if (defaultObsLines.length > 0) {
            xml.push("      <observables>", ...defaultObsLines, "      </observables>");
        }
        xml.push("    </task>");
        for (const tk of this.tasks){
            const tkName = sanitizeEsmlIdent(tk.name, "task");
            xml.push(`    <task name="${escapeXml(tkName)}" kind="${escapeXml(tk.kind)}" system="S">`);
            if (tk.tspan) {
                const tu = normalizeDurationUnit(tk.timeUnit || this.timeUnit);
                xml.push(`      <tspan start="${formatNum(tk.tspan[0])}${escapeXml(tu)}" end="${formatNum(tk.tspan[1])}${escapeXml(tu)}"/>`);
            }
            const selects = tk.select && tk.select.length > 0 ? tk.select : tk.kind === "optimize" && this.objective ? [
                "obj1"
            ] : [];
            if (selects.length === 1) {
                const p = selects[0].startsWith("m.") ? selects[0] : `m.${selects[0]}`;
                xml.push(`      <selectObjective path="${escapeXml(p)}"/>`);
            } else if (selects.length >= 2) {
                xml.push('      <multiObjective method="weightedSum">');
                for (const s of selects){
                    const p = s.startsWith("m.") ? s : `m.${s}`;
                    xml.push(`        <objTerm path="${escapeXml(p)}" weight="1.0"/>`);
                }
                xml.push("      </multiObjective>");
            }
            if (tk.solver && tk.solver.trim()) {
                xml.push(`      <solver name="${escapeXml(normalizeSolverName(tk.solver))}"/>`);
            }
            const obsList = tk.obs?.length ? tk.obs : this.vars.filter((v)=>v.observable !== false).map((v)=>v.name);
            const tkObsLines = [];
            for (const o of obsList){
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
    toEsmlx(_opts = {}) {
        throw new LuraLibraryError("LURA-LIB-003", ".esmlx 加密模型封装与纯内存解密直算仅面向 Ai4Energy 工业商业版及旗舰求解内核提供" + "（用于保护核心机理方程与行业模型库知识产权）。" + "详情请参阅 RUNTIME_LICENSE.md 或联系项目组邮箱 mingtao@xjtu.edu.cn。");
    }
    async solve(opts = {}) {
        return runRemoteEsml(this.toEsml(), {
            host: opts.host ?? this.host,
            task: opts.task,
            apiKey: opts.apiKey,
            timeoutMs: opts.timeoutMs,
            signal: opts.signal,
            filename: opts.filename ?? `${sanitizeEsmlIdent(this.name)}.esml`,
            fetchFn: opts.fetchFn
        });
    }
}
function splitEndpoint(endpoint) {
    const s = String(endpoint || "").trim();
    const dot = s.indexOf(".");
    if (dot <= 0 || dot >= s.length - 1) return null;
    return [
        s.slice(0, dot),
        s.slice(dot + 1)
    ];
}
export class Project {
    name;
    templateId;
    title;
    industry;
    nodes = [];
    edges = [];
    _edgeSeq = 0;
    constructor(name = "StudioProject", meta = {}){
        this.name = name;
        this.templateId = meta.templateId || "custom";
        this.title = meta.title || name;
        this.industry = meta.industry || "综合能源";
    }
    addNode(node) {
        if (this.nodes.some((n)=>n.id === node.id)) {
            throw new Error(`节点标识重复：${node.id}`);
        }
        this.nodes.push({
            id: node.id,
            kind: node.kind,
            label: node.label || node.id,
            tag: node.tag || "",
            x: Math.round(node.x),
            y: Math.round(node.y),
            params: {
                ...node.params || {}
            },
            ...node.paramSpecs ? {
                paramSpecs: {
                    ...node.paramSpecs
                }
            } : {}
        });
        return this;
    }
    removeNode(nodeId) {
        this.nodes = this.nodes.filter((n)=>n.id !== nodeId);
        this.edges = this.edges.filter((e)=>!e.from.startsWith(`${nodeId}.`) && !e.to.startsWith(`${nodeId}.`));
        return this;
    }
    connect(from, to, medium = "process", catalogByKind, opts) {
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
            const fromNode = this.nodes.find((n)=>n.id === fromId);
            const toNode = this.nodes.find((n)=>n.id === toId);
            if (!fromNode || !toNode) {
                if (strict) throw new Error(`连线引用了不存在的节点：${!fromNode ? fromId : toId}`);
                return this;
            }
            if (catalogByKind) {
                const fPorts = catalogByKind[fromNode.kind]?.ports;
                const tPorts = catalogByKind[toNode.kind]?.ports;
                if (fPorts && !fPorts.some((p)=>p.id === fromPort)) {
                    if (strict) throw new Error(`节点 ${fromId}（${fromNode.kind}）不存在端口 "${fromPort}"`);
                    return this;
                }
                if (tPorts && !tPorts.some((p)=>p.id === toPort)) {
                    if (strict) throw new Error(`节点 ${toId}（${toNode.kind}）不存在端口 "${toPort}"`);
                    return this;
                }
            }
        }
        const exists = this.edges.some((e)=>e.from === from && e.to === to);
        if (!exists) {
            this._edgeSeq += 1;
            this.edges.push({
                id: `edge_${this._edgeSeq}`,
                from,
                to,
                medium
            });
        }
        return this;
    }
    disconnect(edgeIndexOrId) {
        if (typeof edgeIndexOrId === "number") {
            this.edges.splice(edgeIndexOrId, 1);
        } else {
            this.edges = this.edges.filter((e)=>e.id !== edgeIndexOrId);
        }
        return this;
    }
    toLayoutJson(catalogByKind) {
        const nodeMap = new Map(this.nodes.map((n)=>[
                n.id,
                n
            ]));
        const cleanEdges = this.edges.filter((e)=>{
            const f = splitEndpoint(e.from);
            const t = splitEndpoint(e.to);
            if (!f || !t) return false;
            const fromNode = nodeMap.get(f[0]);
            const toNode = nodeMap.get(t[0]);
            if (!fromNode || !toNode || f[0] === t[0]) return false;
            if (catalogByKind) {
                const fPorts = catalogByKind[fromNode.kind]?.ports;
                const tPorts = catalogByKind[toNode.kind]?.ports;
                if (fPorts && !fPorts.some((p)=>p.id === f[1])) return false;
                if (tPorts && !tPorts.some((p)=>p.id === t[1])) return false;
            }
            return true;
        });
        const parameterUnits = {};
        const visualElements = {};
        const parameters = [];
        for (const n of this.nodes){
            const entry = catalogByKind?.[n.kind];
            if (entry && !visualElements[n.kind]) {
                const badgeLayout = Array.isArray(entry.badge_layout) ? [
                    ...entry.badge_layout
                ] : [
                    "header",
                    "metrics"
                ];
                visualElements[n.kind] = {
                    icon_key: entry.icon_key || n.kind,
                    ports: (entry.ports || []).map((p)=>({
                            ...p
                        })),
                    badge_layout: badgeLayout,
                    ...Array.isArray(entry.badges) ? {
                        badges: entry.badges.map((b)=>({
                                ...b
                            }))
                    } : {},
                    default_size: entry.default_size ? {
                        width: entry.default_size.width,
                        height: entry.default_size.height
                    } : {
                        width: 224,
                        height: 116
                    }
                };
            }
            const defParams = entry?.defaultParams || {};
            const mergedSpecs = {
                ...defParams,
                ...n.paramSpecs || {}
            };
            if (Object.keys(mergedSpecs).length > 0) {
                const unitMap = parameterUnits[n.kind] || {};
                for (const [pk, spec] of Object.entries(mergedSpecs)){
                    unitMap[pk] = {
                        unit: spec.unit || "",
                        displayUnit: spec.displayUnit || spec.unit || "(-)"
                    };
                }
                parameterUnits[n.kind] = unitMap;
            }
            for (const [pk, val] of Object.entries(n.params || {})){
                const spec = mergedSpecs[pk];
                parameters.push({
                    nodeId: n.id,
                    key: pk,
                    value: val,
                    unit: spec?.unit || "",
                    displayUnit: spec?.displayUnit || spec?.unit || "(-)"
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
                industry: this.industry
            },
            nodes: this.nodes.map((n)=>({
                    id: n.id,
                    kind: n.kind,
                    tag: n.tag || "",
                    label: n.label || n.id,
                    x: Math.round(n.x),
                    y: Math.round(n.y),
                    params: {
                        ...n.params
                    }
                })),
            edges: cleanEdges.map((e, idx)=>({
                    id: e.id || `edge_${idx + 1}`,
                    from: e.from,
                    to: e.to,
                    medium: e.medium || "process"
                })),
            parameters,
            ...Object.keys(parameterUnits).length > 0 ? {
                parameterUnits
            } : {},
            ...Object.keys(visualElements).length > 0 ? {
                visualElements
            } : {}
        };
    }
    buildCanonicalPlan(catalogByKind) {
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
                        anchoredPorts: []
                    }
                ],
                instances: [
                    {
                        name: "root",
                        model: placeholderModel,
                        x: 0,
                        y: 0,
                        stateVar: "state",
                        isCanvasNode: false,
                        overrides: []
                    }
                ],
                edges: []
            };
        }
        const usedInstNames = new Set();
        const rawIdToInst = new Map();
        const nodeByRawId = new Map();
        let maxX = 0;
        let maxY = 0;
        for (const n of this.nodes){
            const instName = sanitizeUniqueIdent(n.id, usedInstNames, "node");
            rawIdToInst.set(n.id, instName);
            nodeByRawId.set(n.id, n);
            if (Number.isFinite(n.x)) maxX = Math.max(maxX, Math.round(n.x));
            if (Number.isFinite(n.y)) maxY = Math.max(maxY, Math.round(n.y));
        }
        const ufParent = new Map();
        const ufFind = (k)=>{
            let cur = ufParent.get(k);
            if (!cur) {
                ufParent.set(k, k);
                return k;
            }
            while(cur !== ufParent.get(cur)){
                cur = ufParent.get(cur);
            }
            let p = k;
            while(p !== cur){
                const next = ufParent.get(p);
                ufParent.set(p, cur);
                p = next;
            }
            return cur;
        };
        const usedEdgeNames = new Set();
        const activeEdges = [];
        const portsByInst = new Map();
        const fromEndpoints = new Set();
        const allEndpoints = [];
        const seenEndpoints = new Set();
        const recordEndpoint = (inst, port, isFrom)=>{
            const ep = `${inst}.${port}`;
            if (!portsByInst.has(inst)) portsByInst.set(inst, new Set());
            portsByInst.get(inst)?.add(port);
            if (!seenEndpoints.has(ep)) {
                seenEndpoints.add(ep);
                allEndpoints.push(ep);
            }
            if (isFrom) fromEndpoints.add(ep);
            return ep;
        };
        this.edges.forEach((e, idx)=>{
            const f = splitEndpoint(e.from);
            const t = splitEndpoint(e.to);
            if (!f || !t || f[0] === t[0]) return;
            const fromNode = nodeByRawId.get(f[0]);
            const toNode = nodeByRawId.get(t[0]);
            if (!fromNode || !toNode) return;
            if (catalogByKind) {
                const fPorts = catalogByKind[fromNode.kind]?.ports;
                const tPorts = catalogByKind[toNode.kind]?.ports;
                if (fPorts && !fPorts.some((p)=>p.id === f[1])) return;
                if (tPorts && !tPorts.some((p)=>p.id === t[1])) return;
            }
            const fromInst = rawIdToInst.get(f[0]);
            const toInst = rawIdToInst.get(t[0]);
            const fromPort = sanitizeEsmlIdent(f[1], "port_out");
            const toPort = sanitizeEsmlIdent(t[1], "port_in");
            const epFrom = `${fromInst}.${fromPort}`;
            const epTo = `${toInst}.${toPort}`;
            const rf = ufFind(epFrom);
            const rt = ufFind(epTo);
            if (rf === rt) return;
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
                medium: mapToCanvasMedium(e.medium)
            });
        });
        const compMembers = new Map();
        for (const ep of allEndpoints){
            const root = ufFind(ep);
            if (!compMembers.has(root)) compMembers.set(root, []);
            compMembers.get(root)?.push(ep);
        }
        const anchoredEndpoints = new Set();
        for (const members of compMembers.values()){
            const chosen = members.find((ep)=>fromEndpoints.has(ep)) ?? members[0];
            if (chosen) anchoredEndpoints.add(chosen);
        }
        const usedModelNames = new Set();
        const modelBySig = new Map();
        const models = [];
        const instances = [];
        for (const n of this.nodes){
            const instName = rawIdToInst.get(n.id);
            const portVars = Array.from(portsByInst.get(instName) ?? []);
            const portSet = new Set(portVars);
            const anchoredPorts = portVars.filter((pv)=>anchoredEndpoints.has(`${instName}.${pv}`));
            const entry = catalogByKind?.[n.kind];
            const mergedSpecs = {
                ...entry?.defaultParams || {},
                ...n.paramSpecs || {}
            };
            const usedLocalNames = new Set(portSet);
            const params = [];
            for (const [rawKey, rawVal] of Object.entries(n.params || {})){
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
                    ...validUnit ? {
                        unit: validUnit
                    } : {},
                    value: rawVal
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
                params: params.map((p)=>[
                        p.name,
                        p.type,
                        p.unit ?? ""
                    ]),
                stateVar,
                portVars,
                anchoredPorts
            });
            let model = modelBySig.get(sig);
            if (!model) {
                const modelName = sanitizeUniqueIdent(baseKind, usedModelNames, "Component");
                model = {
                    name: modelName,
                    params: params.map((p)=>({
                            ...p
                        })),
                    stateVar,
                    stateInit: 1,
                    portVars,
                    anchoredPorts
                };
                modelBySig.set(sig, model);
                models.push(model);
            }
            const overrides = [];
            for(let i = 0; i < params.length; i += 1){
                const cur = params[i];
                const def = model.params[i];
                if (def && cur.value !== def.value) {
                    overrides.push({
                        param: cur.name,
                        value: cur.value,
                        ...cur.unit ? {
                            unit: cur.unit
                        } : {}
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
                overrides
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
            edges: activeEdges.map((e)=>({
                    name: e.name,
                    from: `${e.fromInst}.${e.fromPort}`,
                    to: `${e.toInst}.${e.toPort}`,
                    medium: e.medium
                }))
        };
    }
    toEsml(catalogByKind) {
        const plan = this.buildCanonicalPlan(catalogByKind);
        const lines = [
            `esml ${plan.ident} version "${ESML_SPEC_VERSION}"`,
            "",
            "meta {",
            `  title "${escapeEsmlString(plan.title)}"`,
            `  description "${escapeEsmlString(plan.description)}"`,
            "}",
            "",
            'ext "esml.ext.canvas" (tier=official, required=false)'
        ];
        for (const m of plan.models){
            lines.push("", `model ${m.name} {`);
            for (const p of m.params){
                const u = p.unit ? ` [${p.unit}]` : "";
                lines.push(`  param ${p.name} : ${p.type}${u} = ${formatNum(p.value)}`);
            }
            lines.push(`  var ${m.stateVar} : Real init ${formatNum(m.stateInit)}`);
            for (const pv of m.portVars){
                lines.push(`  var ${pv} : Real init ${formatNum(m.stateInit)}`);
            }
            lines.push(`  eq eq_${m.stateVar} : ${m.stateVar} = ${formatNum(m.stateInit)}`);
            for (const ap of m.anchoredPorts){
                lines.push(`  eq eq_${ap} : ${ap} = ${m.stateVar}`);
            }
            lines.push("}");
        }
        lines.push("", "system S {");
        for (const inst of plan.instances){
            lines.push(`  inst ${inst.name} : ${inst.model}`);
        }
        for (const e of plan.edges){
            lines.push(`  connect ${e.name} : ${e.from} -> ${e.to}`);
        }
        const canvasNodes = plan.instances.filter((inst)=>inst.isCanvasNode);
        if (canvasNodes.length === 0 && plan.edges.length === 0) {
            lines.push(`  canvas (grid=24, w=${formatNum(plan.canvasW)}, h=${formatNum(plan.canvasH)}, theme=isa101Silent) {}`);
        } else {
            lines.push(`  canvas (grid=24, w=${formatNum(plan.canvasW)}, h=${formatNum(plan.canvasH)}, theme=isa101Silent) {`);
            for (const inst of canvasNodes){
                lines.push(`    node ${inst.name} (x=${formatNum(inst.x)}, y=${formatNum(inst.y)})`);
            }
            for (const e of plan.edges){
                lines.push(`    edge ${e.name} (medium=${e.medium})`);
            }
            lines.push("  }");
        }
        lines.push("}", "", "task lura_project_steady : steady (system=S) {");
        for (const inst of plan.instances){
            for (const ovr of inst.overrides){
                const u = ovr.unit ? ` [${ovr.unit}]` : "";
                lines.push(`  override ${inst.name}.${ovr.param} = ${formatNum(ovr.value)}${u}`);
            }
        }
        for (const inst of plan.instances){
            lines.push(`  obs ${inst.name}.${inst.stateVar}`);
        }
        lines.push("}");
        return lines.join("\n") + "\n";
    }
    toXml(catalogByKind) {
        const plan = this.buildCanonicalPlan(catalogByKind);
        const canonicalEsml = this.toEsml(catalogByKind).trimEnd().replaceAll("?>", "? >");
        const xml = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            `<esml xmlns="${ESML_V3_NS}" schema="${ESML_V3_SCHEMA}" name="${escapeXml(plan.ident)}" version="${ESML_SPEC_VERSION}">`,
            "  <metadata>",
            `    <title>${escapeXml(plan.title)}</title>`,
            `    <description>${escapeXml(plan.description)}</description>`,
            "  </metadata>",
            "  <extensions>",
            '    <extension ns="esml.ext.canvas" tier="official" required="false"/>',
            "  </extensions>",
            "  <models>"
        ];
        for (const m of plan.models){
            xml.push(`    <model name="${escapeXml(m.name)}">`);
            if (m.params.length > 0) {
                xml.push("      <parameters>");
                for (const p of m.params){
                    const u = p.unit ? ` unit="${escapeXml(p.unit)}"` : "";
                    xml.push(`        <parameter name="${escapeXml(p.name)}" type="${p.type}" default="${formatNum(p.value)}"${u}/>`);
                }
                xml.push("      </parameters>");
            }
            xml.push("      <variables>");
            xml.push(`        <variable name="${escapeXml(m.stateVar)}" type="Real" initial="${formatNum(m.stateInit)}"/>`);
            for (const pv of m.portVars){
                xml.push(`        <variable name="${escapeXml(pv)}" type="Real" initial="${formatNum(m.stateInit)}"/>`);
            }
            xml.push("      </variables>");
            xml.push("      <equations>");
            xml.push(`        <equation name="eq_${escapeXml(m.stateVar)}">${escapeXml(m.stateVar)} = ${formatNum(m.stateInit)}</equation>`);
            for (const ap of m.anchoredPorts){
                xml.push(`        <equation name="eq_${escapeXml(ap)}">${escapeXml(ap)} = ${escapeXml(m.stateVar)}</equation>`);
            }
            xml.push("      </equations>");
            xml.push("    </model>");
        }
        xml.push("  </models>", "  <systems>", '    <system name="S">', "      <instances>");
        for (const inst of plan.instances){
            xml.push(`        <instance name="${escapeXml(inst.name)}" model="${escapeXml(inst.model)}"/>`);
        }
        xml.push("      </instances>");
        if (plan.edges.length > 0) {
            xml.push("      <connections>");
            for (const e of plan.edges){
                xml.push(`        <connection name="${escapeXml(e.name)}" from="${escapeXml(e.from)}" to="${escapeXml(e.to)}"/>`);
            }
            xml.push("      </connections>");
        }
        const canvasNodes = plan.instances.filter((inst)=>inst.isCanvasNode);
        if (canvasNodes.length === 0 && plan.edges.length === 0) {
            xml.push(`      <canvas grid="24" w="${formatNum(plan.canvasW)}" h="${formatNum(plan.canvasH)}" theme="isa101Silent"/>`);
        } else {
            xml.push(`      <canvas grid="24" w="${formatNum(plan.canvasW)}" h="${formatNum(plan.canvasH)}" theme="isa101Silent">`);
            for (const inst of canvasNodes){
                xml.push(`        <node instance="${escapeXml(inst.name)}" x="${formatNum(inst.x)}" y="${formatNum(inst.y)}"/>`);
            }
            for (const e of plan.edges){
                xml.push(`        <edge connection="${escapeXml(e.name)}" medium="${escapeXml(e.medium)}"/>`);
            }
            xml.push("      </canvas>");
        }
        xml.push("    </system>", "  </systems>", "  <tasks>", '    <task name="lura_project_steady" kind="steady" system="S">');
        const overrideLines = [];
        for (const inst of plan.instances){
            for (const ovr of inst.overrides){
                const u = ovr.unit ? ` unit="${escapeXml(ovr.unit)}"` : "";
                overrideLines.push(`        <override path="${escapeXml(inst.name)}.${escapeXml(ovr.param)}" value="${formatNum(ovr.value)}"${u}/>`);
            }
        }
        if (overrideLines.length > 0) {
            xml.push("      <overrides>", ...overrideLines, "      </overrides>");
        }
        xml.push("      <observables>");
        for (const inst of plan.instances){
            xml.push(`        <observable path="${escapeXml(inst.name)}.${escapeXml(inst.stateVar)}"/>`);
        }
        xml.push("      </observables>", "    </task>", "  </tasks>", `  <?esml-t-canonical\n${canonicalEsml}\n?>`, "</esml>");
        return xml.join("\n") + "\n";
    }
}

// ==================== LuraLibrary & Studio 适配层 ====================
export async function verifySha256(content, expectedSha256, label = "标准库资源") {
    const expected = String(expectedSha256 ?? "").trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(expected)) {
        throw new LuraLibraryError("LURA-LIB-004", `${label} 的期望 SHA-256 格式无效（须为 64 位十六进制摘要）：${expectedSha256}`, {
            expected: expectedSha256,
            label
        });
    }
    const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
        throw new LuraLibraryError("LURA-LIB-004", `当前运行环境缺少 Web Crypto SHA-256 能力，无法校验 ${label} 完整性。`, {
            label
        });
    }
    const digestBuf = await subtle.digest("SHA-256", bytes);
    const actual = Array.from(new Uint8Array(digestBuf)).map((b)=>b.toString(16).padStart(2, "0")).join("");
    if (actual !== expected) {
        throw new LuraLibraryError("LURA-LIB-004", `${label} 的 SHA-256 校验和不符：期望 ${expected}，实际 ${actual}。请重新拉取官方标准库并核验完整性。`, {
            expected,
            actual,
            label
        });
    }
    return actual;
}
const FALLBACK_STUDIO_MEDIUM = {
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
    control: "process"
};
const FALLBACK_STUDIO_CATEGORY = {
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
    core: "power"
};
export function mapMediumToStudio(rawMedium, vocab) {
    const key = String(rawMedium || "process").trim().toLowerCase();
    const entry = vocab?.media?.[key];
    if (entry?.studio_medium) return entry.studio_medium;
    if (vocab?.media) {
        for (const val of Object.values(vocab.media)){
            if (Array.isArray(val.aliases) && val.aliases.includes(key) && val.studio_medium) {
                return val.studio_medium;
            }
        }
    }
    return FALLBACK_STUDIO_MEDIUM[key] ?? "process";
}
export function mapDisciplineToStudioCategory(discipline, vocab) {
    const key = String(discipline || "core").trim().toLowerCase();
    const entry = vocab?.disciplines?.[key];
    if (entry?.studio_category) return entry.studio_category;
    if (vocab?.disciplines) {
        for (const val of Object.values(vocab.disciplines)){
            if (Array.isArray(val.aliases) && val.aliases.includes(key) && val.studio_category) {
                return val.studio_category;
            }
        }
    }
    return FALLBACK_STUDIO_CATEGORY[key] ?? "power";
}
export function toStudioCatalogEntry(comp, vocabOverride) {
    const vocab = vocabOverride ?? comp.vocab ?? null;
    const vis = comp.visual;
    const category = mapDisciplineToStudioCategory(comp.discipline, vocab);
    const rawPorts = vis?.ports ?? [];
    const primaryPort = rawPorts.find((p)=>p.medium !== "signal") ?? rawPorts[0];
    const rawMedium = primaryPort?.medium || (comp.discipline === "electric" ? "electric" : "process");
    const studioMedium = mapMediumToStudio(rawMedium, vocab);
    const ports = rawPorts.map((p)=>({
            id: p.id,
            name: p.label,
            label: p.label,
            kind: p.kind,
            esml_ref: p.esml_ref,
            dir: p.dir,
            side: p.side,
            offset: p.offset,
            medium: mapMediumToStudio(p.medium, vocab),
            raw_medium: p.medium
        }));
    const defaultParams = {};
    const pDefaults = comp.param_defaults || {};
    const visParams = (comp.params && comp.params.length > 0 ? comp.params : vis?.params) ?? [];
    for (const pr of visParams){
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
            step: pr.step
        };
    }
    const displayName = vis?.display_name || comp.model_name;
    const shortDesc = vis?.short_desc || comp.model_name.slice(0, 14);
    const iconKey = vis?.icon_key || "Vessel";
    const defaultSize = vis?.default_size ? {
        width: vis.default_size.width,
        height: vis.default_size.height
    } : {
        width: 96,
        height: 72
    };
    return {
        kind: comp.component_id,
        component_id: comp.component_id,
        name: displayName,
        aliases: [
            comp.model_name,
            comp.component_id,
            comp.domain,
            comp.discipline,
            shortDesc
        ],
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
        badges: (vis?.badges ?? []).map((b)=>({
                ...b
            })),
        badge_layout: [
            "header",
            "metrics"
        ],
        defaultParams,
        tasks: (comp.tasks ?? []).map((t)=>({
                ...t
            })),
        tier: comp.tier,
        domain: comp.domain,
        esml_path: comp.esml_path,
        xml_path: comp.xml_path,
        esml: comp.esml,
        xml: comp.xml,
        source: "library"
    };
}
export async function runJob(comp, opts = {}) {
    const backend = opts.backend ?? "auto";
    const mode = opts.mode ?? "run";
    if (comp.isEncrypted && backend === "local") {
        throw new LuraLibraryError("LURA-LIB-003", `组件 ${comp.component_id} 为加密模型包（.esmlx），需商业求解内核在内存中解密直算，不支持本地执行。`);
    }
    if (backend === "local") {
        throw new LuraLibraryError("LURA-LIB-002", "浏览器与 Lura.ts 环境不内置本地原生求解器，无法执行 backend=\"local\"；请配置 ESML_SERVER_URL 改用远端求解服务，或联系 Ai4Energy（mingtao@xjtu.edu.cn）。");
    }
    let base;
    try {
        base = resolveEsmlHost(opts.server ?? opts.host);
    } catch  {
        throw new LuraLibraryError("LURA-LIB-005", "未配置远端 ESML 求解服务地址：请传入 server/host 或设置环境变量 ESML_SERVER_URL 与 ESML_API_KEY。");
    }
    const envObj = globalThis.process?.env;
    const apiKey = String(opts.apiKey ?? envObj?.ESML_API_KEY ?? "").trim();
    const fetchImpl = opts.fetchFn ?? ((input, init)=>globalThis.fetch(input, init));
    const headers = {
        "Content-Type": "application/json",
        Accept: "application/json"
    };
    if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
        headers["X-Ai4E-Key"] = apiKey;
    }
    const chosenTask = opts.task ?? comp.tasks?.[0]?.name;
    const filename = comp.esml_path?.split("/").pop() || `${comp.model_name}.esml`;
    if (mode === "check") {
        if (comp.isEncrypted) {
            throw new LuraLibraryError("LURA-LIB-003", "加密模型包（.esmlx）不支持客户端明文校验，请直接提交商业求解内核执行。");
        }
        try {
            const resp = await fetchImpl(`${base}/v1/jobs`, {
                method: "POST",
                headers,
                body: JSON.stringify({
                    mode: "check",
                    source_esml: comp.esml,
                    filename,
                    ...chosenTask ? {
                        task: chosenTask
                    } : {}
                }),
                signal: opts.signal
            });
            if (!resp.ok) {
                const txt = await resp.text().catch(()=>"");
                throw new LuraLibraryError("LURA-LIB-005", `远端校验失败 HTTP ${resp.status}: ${txt}`);
            }
            const raw = await resp.json();
            if (raw.ok === false) {
                throw new LuraLibraryError("LURA-LIB-005", `远端校验未通过：${String(raw.error ?? raw.message ?? JSON.stringify(raw))}`, {
                    raw
                });
            }
            return {
                ...normalizeSolveResult({
                    ...raw,
                    ok: true
                }, typeof raw.job_id === "string" ? raw.job_id : undefined),
                details: raw,
                raw
            };
        } catch (err) {
            if (err instanceof LuraLibraryError) throw err;
            if (err instanceof DOMException && err.name === "AbortError") throw err;
            const rawMsg = err instanceof Error ? err.message : String(err);
            throw new LuraLibraryError("LURA-LIB-005", `无法连接远端 ESML 校验服务（${base}/v1/jobs）：${rawMsg}。` + `请检查 ESML_SERVER_URL（${base}）是否可达、确认已配置 ESML_API_KEY，` + `或参考 examples/01_node_model_xml_and_remote.ts 中的本地桥接启动方式。`, {
                cause: err,
                url: `${base}/v1/jobs`
            });
        }
    }
    const payload = comp.isEncrypted ? {
        source_esmlx_b64: comp.esmlxBase64 || "",
        filename: filename.endsWith(".esmlx") ? filename : `${comp.model_name}.esmlx`,
        ...chosenTask ? {
            task: chosenTask
        } : {}
    } : {
        source_esml: comp.esml,
        filename,
        ...chosenTask ? {
            task: chosenTask
        } : {}
    };
    try {
        return await executeRemoteJobPayload(payload, {
            host: base,
            task: chosenTask,
            apiKey,
            timeoutMs: opts.timeoutMs,
            signal: opts.signal,
            filename,
            fetchFn: opts.fetchFn
        });
    } catch (err) {
        if (err instanceof LuraLibraryError) throw err;
        if (err instanceof DOMException && err.name === "AbortError") throw err;
        const errCode = err && typeof err === "object" && "code" in err ? err.code : undefined;
        throw new LuraLibraryError("LURA-LIB-005", err instanceof Error ? err.message : String(err), {
            cause: err,
            ...errCode !== undefined ? {
                remoteCode: errCode
            } : {}
        });
    }
}
export class LuraLibrary {
    baseUrl;
    fetchFn;
    catalogCache = null;
    vocabCache = undefined;
    domainVisualCache = new Map();
    constructor(baseUrl = "/library", opts = {}){
        this.baseUrl = String(baseUrl || "/library").replace(/\/+$/, "");
        this.fetchFn = opts.fetchFn ?? ((input, init)=>globalThis.fetch(input, init));
    }
    urlFor(relPath) {
        return `${this.baseUrl}/${String(relPath).replace(/^\/+/, "")}`;
    }
    async safeFetch(url, init) {
        try {
            return await this.fetchFn(url, init);
        } catch (err) {
            if (err instanceof LuraLibraryError) throw err;
            if (err instanceof DOMException && err.name === "AbortError") throw err;
            const rawMsg = err instanceof Error ? err.message : String(err);
            const isRelative = !/^https?:\/\//i.test(this.baseUrl);
            if (isRelative) {
                throw new LuraLibraryError("LURA-LIB-001", `无法在当前环境请求相对路径标准库资源 ${url}（${rawMsg}）。` + `相对路径（如 "/library"）仅适用于浏览器同源工作台；` + `在 Node.js 环境中请传入完整 HTTP URL（如 new LuraLibrary("http://127.0.0.1:8080/library")），` + `或配合 ESML_LIBRARY_PATH 注入自定义 fetchFn（详见 examples/02_node_library_and_3nf.ts）。`, {
                    url,
                    baseUrl: this.baseUrl,
                    cause: err
                });
            }
            throw new LuraLibraryError("LURA-LIB-001", `请求标准库资源失败 ${url}（${rawMsg}）。请确认标准库 HTTP 服务已启动且地址 ${this.baseUrl} 可达。`, {
                url,
                baseUrl: this.baseUrl,
                cause: err
            });
        }
    }
    async fetchJson(relPath) {
        const url = this.urlFor(relPath);
        const resp = await this.safeFetch(url, {
            headers: {
                Accept: "application/json"
            }
        });
        if (!resp.ok) {
            throw new LuraLibraryError("LURA-LIB-001", `无法加载标准库资源 ${url}（HTTP ${resp.status}）。请确认标准库目录已部署至 ${this.baseUrl}。`);
        }
        return await resp.json();
    }
    async fetchText(relPath) {
        const url = this.urlFor(relPath);
        const resp = await this.safeFetch(url);
        if (!resp.ok) {
            throw new LuraLibraryError("LURA-LIB-001", `无法加载标准库模型文件 ${url}（HTTP ${resp.status}）。`);
        }
        return await resp.text();
    }
    async loadCatalog() {
        if (!this.catalogCache) {
            const data = await this.fetchJson("catalog.json");
            if (!data || typeof data !== "object" || !Array.isArray(data.components)) {
                throw new LuraLibraryError("LURA-LIB-004", `标准库索引 ${this.urlFor("catalog.json")} 结构损坏：缺少 components 数组。`);
            }
            this.catalogCache = data;
        }
        return this.catalogCache;
    }
    async loadVocab() {
        if (this.vocabCache !== undefined) return this.vocabCache;
        try {
            this.vocabCache = await this.fetchJson("schemas/visual-vocab.v2.json");
        } catch  {
            this.vocabCache = null;
        }
        return this.vocabCache;
    }
    async loadDomainVisual(domain) {
        if (this.domainVisualCache.has(domain)) {
            return this.domainVisualCache.get(domain) ?? null;
        }
        try {
            const data = await this.fetchJson(`${domain}/visual-3nf.json`);
            this.domainVisualCache.set(domain, data);
            return data;
        } catch  {
            this.domainVisualCache.set(domain, null);
            return null;
        }
    }
    async search(query = "", filter = {}) {
        const catalog = await this.loadCatalog();
        const q = String(query || "").trim().toLowerCase();
        const discF = filter.discipline?.trim().toLowerCase();
        const tierF = filter.tier?.trim().toLowerCase();
        const domF = filter.domain?.trim().toLowerCase();
        const domains = Array.from(new Set(catalog.components.map((c)=>c.domain)));
        const visByCid = new Map();
        await Promise.all(domains.map(async (d)=>{
            const vf = await this.loadDomainVisual(d);
            for (const b of vf?.bindings ?? []){
                visByCid.set(b.component_id, b);
            }
        }));
        const hits = [];
        for (const c of catalog.components){
            if (discF && String(c.discipline || "").toLowerCase() !== discF) continue;
            if (tierF && String(c.tier || "").toLowerCase() !== tierF) continue;
            if (domF && String(c.domain || "").toLowerCase() !== domF) continue;
            const vis = visByCid.get(c.component_id);
            const enriched = {
                ...c,
                display_name: vis?.display_name ?? c.display_name ?? c.model_name,
                short_desc: vis?.short_desc ?? c.short_desc ?? "",
                tag_prefix: vis?.tag_prefix ?? c.tag_prefix ?? "",
                icon_key: vis?.icon_key ?? c.icon_key ?? ""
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
                    enriched.icon_key
                ].filter(Boolean).join(" ").toLowerCase();
                if (!hay.includes(q)) continue;
            }
            hits.push(enriched);
        }
        return hits;
    }
    async load(componentId, opts = {}) {
        const catalog = await this.loadCatalog();
        const rec = catalog.components.find((c)=>c.component_id === componentId);
        if (!rec) {
            throw new LuraLibraryError("LURA-LIB-001", `在标准库 ${this.baseUrl} 中未找到组件 "${componentId}"。`);
        }
        const [esml, xml, domainVis, vocab] = await Promise.all([
            this.fetchText(rec.esml_path),
            rec.xml_path ? this.fetchText(rec.xml_path).catch(()=>"") : Promise.resolve(""),
            this.loadDomainVisual(rec.domain),
            this.loadVocab()
        ]);
        if (opts.verifyChecksum !== false) {
            if (rec.sha256_esml) {
                await verifySha256(esml, rec.sha256_esml, rec.esml_path);
            }
            if (xml && rec.sha256_xml) {
                await verifySha256(xml, rec.sha256_xml, rec.xml_path || rec.component_id);
            }
        }
        const visual = domainVis?.bindings?.find((b)=>b.component_id === componentId) ?? null;
        const pDefaults = {
            ...rec.param_defaults ?? {}
        };
        const params = (visual?.params ?? []).map((pr)=>({
                ...pr,
                ...typeof pDefaults[pr.esml_ref] === "number" ? {
                    default: pDefaults[pr.esml_ref]
                } : {}
            }));
        const comp = {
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
            tasks: (rec.tasks ?? []).map((t)=>({
                    ...t
                })),
            variables: rec.variables,
            decisions: rec.decisions ?? 0,
            fluids: [
                ...rec.fluids ?? []
            ],
            execution_profile: rec.execution_profile,
            description: rec.description,
            disclaimer: rec.disclaimer ?? null,
            isEncrypted: false,
            toEsml () {
                return esml;
            },
            toXml () {
                return xml;
            },
            toEsmlx () {
                throw new LuraLibraryError("LURA-LIB-003", ".esmlx 加密模型封装与纯内存解密直算仅面向 Ai4Energy 商业版及旗舰求解内核提供。详情请参阅 RUNTIME_LICENSE.md 或联系 mingtao@xjtu.edu.cn。");
            },
            run (runOpts = {}) {
                return runJob(this, {
                    ...runOpts,
                    mode: "run"
                });
            },
            check (checkOpts = {}) {
                return runJob(this, {
                    ...checkOpts,
                    mode: "check"
                });
            }
        };
        return comp;
    }
}
