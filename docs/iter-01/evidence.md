# 迭代 1 · 红→绿→变异证据

> 测试文件：`tests/iter-01/registration.test.ts`（行号 12 / 36 / 60 与已签字闸门 A1 一致）
> 前置：闸门已由刘双瑜于 2026-12-31 08:27 签字；本阶段只写了实体类、用例入口薄壳与验收测试，**未写业务实现**，红来自业务规则尚未成立。

## 1 红证据（实现前）

命令：`pnpm test`（`vitest run`）

```text
 FAIL  tests/iter-01/registration.test.ts > US-1 报名成功与提交校验 > 正常报名成功 @ac AC-1.1
Error: 未实现：createActivity
 ❯ Object.createActivity src/use-cases/index.ts:28:13
 ❯ tests/iter-01/registration.test.ts:13:24
```

<!-- ev AC-1.1 red 2026-12-31T11:00:35+08:00 -->

```text
 FAIL  tests/iter-01/registration.test.ts > US-1 报名成功与提交校验 > 重复提交报名 @ac AC-1.2
Error: 未实现：createActivity
 ❯ Object.createActivity src/use-cases/index.ts:28:13
 ❯ tests/iter-01/registration.test.ts:37:24
```

<!-- ev AC-1.2 red 2026-12-31T11:00:35+08:00 -->

```text
 FAIL  tests/iter-01/registration.test.ts > US-1 报名成功与提交校验 > 名额已满 @ac AC-1.3
Error: 未实现：createActivity
 ❯ Object.createActivity src/use-cases/index.ts:28:13
 ❯ tests/iter-01/registration.test.ts:61:24

 Test Files  1 failed (1)
      Tests  3 failed (3)
```

<!-- ev AC-1.3 red 2026-12-31T11:00:35+08:00 -->

## 2 单元测试红→绿（有逻辑实现必须先红后绿）

`tests/unit/registration-rules.test.ts`（3 条纯规则断言）。先建测试文件、规则模块尚未实现时跑红：

```text
 FAIL  tests/unit/registration-rules.test.ts [ tests/unit/registration-rules.test.ts ]
 Test Files  1 failed (1)
      Tests  no tests
```

<!-- ev unit registration-rules.test.ts red 2026-12-31T11:02:30+08:00 -->

实现 `src/domain/registration-rules.ts` 后跑绿：

```text
 ✓ tests/unit/registration-rules.test.ts (3 tests) 20ms
```

<!-- ev unit registration-rules.test.ts green 2026-12-31T11:02:55+08:00 -->

## 3 绿证据（实现后）

命令：`pnpm verify`（`pnpm check && pnpm lint && pnpm test`）

```text
 ✓ tests/unit/registration-rules.test.ts (3 tests) 13ms
 ✓ tests/iter-01/registration.test.ts (3 tests) 119ms

 Test Files  2 passed (2)
      Tests  6 passed (6)
```

<!-- ev AC-1.1 green 2026-12-31T11:02:55+08:00 -->
<!-- ev AC-1.2 green 2026-12-31T11:02:55+08:00 -->
<!-- ev AC-1.3 green 2026-12-31T11:02:55+08:00 -->

## 4 反向验证（按闸门 A3 三次变异，各看一次红，随后恢复实现）

**变异 1**：去掉 `register()` 中「该学生对活动 X 是否已有有效报名」业务唯一性校验 → 预期 AC-1.2 变红。

```text
 FAIL  tests/iter-01/registration.test.ts > US-1 报名成功与提交校验 > 重复提交报名 @ac AC-1.2
QueryFailedError: SqliteError: UNIQUE constraint failed: registrations.activityId, registrations.studentId, registrations.status
 Tests  1 failed | 2 skipped (3)
```

<!-- ev AC-1.2 mutation 2026-12-31T11:03:25+08:00 -->

**变异 2**：把满额判断 `isCapacityFull(activity.capacity, activeCount)` 放宽为 `activeCount > activity.capacity`（等价于 `<` 改 `<=`）→ 预期 AC-1.3 变红。

```text
 FAIL  tests/iter-01/registration.test.ts > US-1 报名成功与提交校验 > 名额已满 @ac AC-1.3
AssertionError: expected true to be false // Object.is equality
 Tests  1 failed | 2 skipped (3)
```

<!-- ev AC-1.3 mutation 2026-12-31T11:03:25+08:00 -->

**变异 3**：把 `toView()` 的 `remaining` 固定回 `activity.capacity`（等价于删掉「剩余名额减 1」更新）→ 预期 AC-1.1 变红。

```text
 FAIL  tests/iter-01/registration.test.ts > US-1 报名成功与提交校验 > 正常报名成功 @ac AC-1.1
AssertionError: expected 30 to be 29 // Object.is equality
 Tests  1 failed | 2 skipped (3)
```

<!-- ev AC-1.1 mutation 2026-12-31T11:03:25+08:00 -->

三次变异后恢复 `src/use-cases/index.ts`，重跑 `pnpm verify` 回到 `6 passed (6)`。

## 5 抽验单现场变异（抽到 AC-1.2，断言级）

抽验单：`docs/iter-01/spot-check-2026-12-31-030338-6cb3.md`。为避免「数据库唯一索引抛错」这类钝变异，另做一次断言级变异：把 `register()` 的拒绝提示 `'你已报名'` 改为 `'报名失败'`。

```text
 FAIL  tests/iter-01/registration.test.ts > US-1 报名成功与提交校验 > 重复提交报名 @ac AC-1.2
AssertionError: expected '报名失败' to be '你已报名' // Object.is equality
 Tests  1 failed | 2 skipped (3)
```

<!-- ev AC-1.2 mutation 2026-12-31T11:03:54+08:00 -->

还原后重跑 `pnpm verify`：`Test Files 2 passed (2)`、`Tests 6 passed (6)`。
