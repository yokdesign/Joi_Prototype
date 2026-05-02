# Joi Prototype — Pull Request 8-Question Review Template

## 基本信息

- PR 标题：
- 分支：
- 作者：
- 日期：

---

## 8 问检查清单

### 1. 这个变更的目标是什么？它解决了什么问题？

> 

### 2. 这个变更是否影响了状态机的转换矩阵？如果是，有没有新增或移除合法转换？

> 

### 3. 安全矩阵是否仍然完整？是否有任何新的 RiskFlag / SafetyMode / FallbackLevel 组合未被覆盖？

> 

### 4. 情绪状态机的阻尼机制是否被保留？有没有跳过阻尼直接转换的路径？

> 

### 5. 变更是否修改了 Provider 接口？如果是，是否保持了向后兼容（providerVersion 字段）？

> 

### 6. 是否有新的 EventEnvelope 事件名？schema_version 是否正确（"1.0" | "1.1"）？

> 

### 7. regression suite 是否仍然 8/8 PASS？demoBeats 和 principleTests 是否通过？

> 

### 8. 这个变更是否与北极星（在场感、一致性、关系连续性）对齐？是否有任何偏离？

> 

---

## 审查结论

- [ ] 通过
- [ ] 需要修改
- [ ] 阻塞

备注：
