// ESML v3.0.1 语法层 L1：代数与微分表达式（一阶热平衡 ODE）
import { Model } from "../../src/index.ts";

const m = new Model("ThermalCoolingODE")
  .param("T_amb", 293.15, "K")
  .param("tau", 5.0, "s")
  .var("T", 373.15, { unit: "K" })
  .equation("der(T) = (T_amb - T) / tau")
  .setTspan(0.0, 20.0, "s")
  .task({ name: "cool_20s", kind: "simulate", tspan: [0.0, 20.0], timeUnit: "s" });

console.log(m.toEsml());
