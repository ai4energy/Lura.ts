// ESML v3.0 语法层 L4：端口与组件建模（面向 ESML Studio 画布节点）
import { Project } from "../../src/index.ts";

const proj = new Project("SinglePumpComponent")
  .addNode({ id: "pump1", kind: "Pump", x: 160, y: 120, params: { dp_MPa: 1.0, eta: 0.82 } });

console.log(JSON.stringify(proj.toLayoutJson(), null, 2));
