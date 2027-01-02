# Lura.ts · ESML v3.0.1 全语法分层示例（13 层对照）

本目录与 `pylura`、`Lura.jl`、`Lura.m` 以及官方规范（[https://www.ai4energy.cn/esml/v3/](https://www.ai4energy.cn/esml/v3/)）逐层一一对应：

| 序号 | 示例文件 | 对应 ESML v3.0.1 语法层 |
|---|---|---|
| 01 | `01_D_skeleton.ts` | D：最小完整骨架（ESML-T + 规范 XML） |
| 02 | `02_L0_type_unit.ts` | L0：物理量纲推导与单位声明 |
| 03 | `03_L1_expr_equation.ts` | L1：代数/微分方程表达式 |
| 04 | `04_L2_discrete_bounds.ts` | L2：带量纲变量上下界与不等式约束 |
| 05 | `05_L3_model_optimize.ts` | L3：双机组经济调度优化（缩减空间匹配） |
| 06 | `06_L4_port_component.ts` | L4：端口与组件建模（3NF 节点） |
| 07 | `07_L5_instance_system.ts` | L5：多实例系统组装 |
| 08 | `08_L6_connect_flowsheet.ts` | L6：工质连线与流程图拓扑 |
| 09 | `09_L7_partition_multi_unit.ts` | L7：多单元并联与守恒耦合 |
| 10 | `10_L8_function_props.ts` | L8：物性函数调用表达式（`propsExpr` / `props.tp_water_h`） |
| 11 | `11_L9_method_schedule.ts` | L9：求解时段与调度任务声明 |
| 12 | `12_T_tasks_multi.ts` | T：单模型多任务挂载 |
| 13 | `13_X_use_roundtrip.ts` | X：规范 XML 导出与 `xmlns` 校验 |

## 运行方式（Node.js 24 原生直跑）
```bash
node examples/esml_spec/01_D_skeleton.ts
```

---
维护团队：Ai4Energy · 数智能源研究组（西安交通大学 绿色氢电全国重点实验室 / 新能源科学技术与工程学院）
