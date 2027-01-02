// ESML v3.0 语法层 L6：工质连接与 3NF 流程图拓扑（朗肯动力主链）
import { Project } from "../../src/index.ts";

const proj = new Project("RankineFlowsheet")
  .addNode({ id: "src", kind: "Source", x: 80, y: 180, params: { fluid: "water", m_dot: 2.0 } })
  .addNode({ id: "pump", kind: "Pump", x: 240, y: 180, params: { dp_MPa: 4.0, eta: 0.82 } })
  .addNode({ id: "boiler", kind: "Boiler", x: 420, y: 180, params: { T_out_K: 750.0 } })
  .addNode({ id: "turbine", kind: "Turbine", x: 600, y: 180, params: { eta: 0.86 } })
  .connect("src.out", "pump.inlet", "water")
  .connect("pump.out", "boiler.inlet", "water")
  .connect("boiler.out", "turbine.inlet", "steam");

console.log(JSON.stringify(proj.toLayoutJson(), null, 2));
