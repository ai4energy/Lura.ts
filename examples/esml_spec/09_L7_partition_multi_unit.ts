// ESML v3.0 语法层 L7：多单元并联分流与能量守恒耦合
import { Model } from "../../src/index.ts";

const m = new Model("ParallelHeatExchangers")
  .param("m_total", 10.0, "kg/s")
  .param("split", 0.4)
  .var("m_a", 4.0, { unit: "kg/s" })
  .var("m_b", 6.0, { unit: "kg/s" })
  .equation("m_a = split * m_total")
  .equation("m_a + m_b = m_total");

console.log(m.toEsml());
