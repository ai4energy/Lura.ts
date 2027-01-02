// ESML v3.0.1 语法层 L9：求解时段与多时段调度声明
import { Model } from "../../src/index.ts";

const m = new Model("TankSchedule")
  .param("T_in", 350.0, "K")
  .param("tau", 120.0, "s")
  .var("T_tank", 300.0, { unit: "K" })
  .equation("der(T_tank) = (T_in - T_tank) / tau")
  .setTspan(0.0, 3600.0, "s")
  .task({ name: "charge_1h", kind: "simulate", tspan: [0.0, 3600.0], timeUnit: "s" });

console.log(m.toEsml());
