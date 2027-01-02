// ESML v3.0.1 语法层 T：同一模型挂载多求解任务（稳态 + 动态仿真）
import { Model } from "../../src/index.ts";

const m = new Model("MultiTaskHeater")
  .param("T_amb", 298.15, "K")
  .param("tau", 10.0, "s")
  .var("T", 360.0, { unit: "K" })
  .equation("der(T) = (T_amb - T) / tau")
  .setTspan(0.0, 60.0, "s")
  .task({ name: "steady_point", kind: "steady" })
  .task({ name: "transient_60s", kind: "simulate", tspan: [0.0, 60.0], timeUnit: "s" });

console.log(m.toEsml());
