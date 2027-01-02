// ESML v3.0 语法层 L0：物理量纲自动推导与单位声明（MPa / kPa / degC）
import { Model } from "../../src/index.ts";

const m = new Model("PressureDropUnits")
  .param("P_in", 1.2, "MPa")
  .param("dP", 150.0, "kPa")
  .var("P_out", 1.0, { unit: "MPa" })
  .equation("P_out = P_in - dP");

console.log(m.toEsml());
