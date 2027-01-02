// ESML v3.0.1 语法层 L2：带物理量纲变量上下界与不等式约束（自动生成同量纲 _lb_val_/_ub_val_ 参数）
import { Model } from "../../src/index.ts";

const m = new Model("BoundedDispatch")
  .param("demand", 80.0, "kW")
  .var("P1", 40.0, { lb: 10.0, ub: 60.0, unit: "kW" })
  .var("P2", 40.0, { lb: 15.0, ub: 70.0, unit: "kW" })
  .equation("P1 + P2 >= demand");

console.log(m.toEsml());
