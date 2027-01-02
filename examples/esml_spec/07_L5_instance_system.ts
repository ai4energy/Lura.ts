// ESML v3.0 语法层 L5：多实例系统组装（水源 + 泵 + 锅炉）
import { Project } from "../../src/index.ts";

const proj = new Project("SteamGeneratorSystem")
  .addNode({ id: "src", kind: "Source", x: 80, y: 160, params: { T_K: 300.0, p_MPa: 0.1 } })
  .addNode({ id: "pump", kind: "Pump", x: 260, y: 160, params: { dp_MPa: 3.9, eta: 0.80 } })
  .addNode({ id: "boiler", kind: "Boiler", x: 440, y: 160, params: { T_out_K: 723.15 } });

console.log(JSON.stringify(proj.toLayoutJson(), null, 2));
