// ESML v3.0 语法层 X：规范 XML 导出与命名空间自检（xmlns="https://www.ai4energy.cn/esml/v3"）
import assert from "node:assert/strict";
import { ESML_V3_NS, Model } from "../../src/index.ts";

const m = new Model("CanonicalRoundtrip")
  .param("P_in", 2.0, "MPa")
  .param("dP", 200.0, "kPa")
  .var("P_out", 1.8, { unit: "MPa" })
  .equation("P_out = P_in - dP");

const xml = m.toXml();
assert.ok(xml.includes(`xmlns="${ESML_V3_NS}"`));
console.log(xml);
