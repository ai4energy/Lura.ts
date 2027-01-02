// ESML v3.0.1 语法层 L3：双机组二次经济调度优化模型（与 pylura / Lura.jl / Lura.m 同题对齐，理论 KKT 最优解 P1=65, P2=35, obj=83.25）
import { Model } from "../../src/index.ts";

const m = new Model("TwoUnitDispatch")
  .param("load", 100.0)
  .var("P1", 50.0, { lb: 10.0, ub: 80.0 })
  .var("P2", 50.0, { lb: 10.0, ub: 80.0 })
  .equation("P1 + P2 = load")
  .minimize("0.01 * P1^2 + 0.2 * P1 + 0.02 * P2^2 + 0.1 * P2");

console.log(m.toEsml());
