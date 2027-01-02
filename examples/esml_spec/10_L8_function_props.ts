// ESML v3.0.1 语法层 L8：内建物性函数调用（Calor 热核表达式 props.tp_water_h）
import { Model, propsExpr } from "../../src/index.ts";

const m = new Model("SteamEnthalpyCheck")
  .param("T_steam", 573.15, "K")
  .param("p_steam", 1.0, "MPa")
  .var("h_steam", 3000.0, { unit: "kJ/kg" })
  .equation(`h_steam = ${propsExpr("h", "water", { T: "T_steam", p: "p_steam" })}`);

console.log(m.toEsml());
