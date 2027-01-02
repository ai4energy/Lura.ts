// ESML v3.0 语法层 D：最小完整骨架（param / var / equation / XML）
import { Model } from "../../src/index.ts";

const m = new Model("HeaterSkeleton")
  .param("T_in", 300.0, "K")
  .param("dT", 25.0, "K")
  .var("T_out", 300.0, { unit: "K" })
  .equation("T_out = T_in + dT");

console.log(m.toEsml());
console.log(m.toXml());
