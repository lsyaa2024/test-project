# 代码导览图（答辩指认用）· 第 07 组

## 1 骨架目录树（半天 2 开工前一次搭好）

```text
E:\test-project/
├─ package.json              # 四个脚本：check / lint / test / verify
├─ tsconfig.json             # experimentalDecorators: true，列类型显式写，不需反射元数据
├─ vitest.config.ts          # node 环境
├─ .gitignore                # node_modules、dist、*.db*
├─ src/
│  ├─ entities/              # ★ 带装饰器的实体类：表结构唯一真源（逐轮增量）
│  ├─ domain/                # Zod 输入 schema + 纯业务规则
│  ├─ use-cases/             # 一个业务动作一个函数
│  ├─ infra/                 # DataSource 组装（唯一碰 DB 连接处）
│  └─ app.ts                 # Fastify 入口：初始化 DataSource，注册路由
├─ tests/                    # 验收测试（tests/iter-NN/）+ 单元测试（tests/unit/）
└─ docs/                     # grill / iter-NN / trace / defense
```

技术栈：TypeScript + Zod + Vitest + TypeORM 1.x / better-sqlite3（Code First，`synchronize: true`）+ Fastify。

`createDataSource()` 在 `src/infra/data-source.ts`：`type: 'better-sqlite3'`、`synchronize: true`、`dropSchema: false`；测试用 `:memory:` 真库，不 mock 数据库。

## 2 逐轮增量实体类清单

| 轮次 | 新增实体 / 字段 | 被哪条已签字 AC 逼出来 | 唯一约束 / 删除关联 | 谁可改 |
|---|---|---|---|---|
| 迭代 1 | `Activity.id`、`Activity.capacity` | AC-1.1（名额上限 30、剩余名额）、AC-1.3（上限 30、当前有效 30、剩余 0） | 暂无 | 组织者（权限实现在迭代 4） |
| 迭代 1 | `Registration.id`、`activityId`、`studentId`、`status` | AC-1.1（状态「已报名」、名单出现 A 且仅 1 次）、AC-1.2（重复提交仅一条有效记录）、AC-1.3（名单无 A） | `@Index(['activityId', 'studentId', 'status'], { unique: true })` 兜底；本轮无删除关联 | 学生本人（权限实现在迭代 4） |

**五问自检**（依据 `templates/项目骨架与数据设计指南.md` §4）：

1. 每个实体 / 字段都能指到 `AC-1.1`～`AC-1.3`，没有提前建截止时刻、角色、标题等后续轮次字段；
2. owner：`Activity` 属组织者、`Registration` 属学生本人，对应 PRD §3 权限矩阵；
3. 唯一约束：AC-1.2 逼出「同一学生对同一活动仅保留一条有效「已报名」记录」，故对 `(activityId, studentId, status)` 加联合唯一索引，`status` 纳入索引以便后续 AC-3.1 取消后重新报名；
4. 本轮没有任何删除场景，不铺 `onDelete` 级联；
5. 验收测试只走 `createApp()` 真实入口造 Given，不直接操作实体管理器。

## 3 自动生成的表结构（运行时由 `synchronize()` 产出）

- `activities`：`id`（自增主键）、`capacity`（integer）
- `registrations`：`id`（自增主键）、`activityId`（integer）、`studentId`（varchar 50）、`status`（varchar 20），以及 `(activityId, studentId, status)` 唯一索引
