import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createUseCases } from '../../src/use-cases';

type UseCases = Awaited<ReturnType<typeof createUseCases>>;
let uc: UseCases;

beforeEach(async () => { uc = await createUseCases(':memory:'); });
afterEach(async () => { await uc.close(); });

describe('US-1 报名成功与提交校验', () => {
  // AC-1.1 正常报名成功：Given 名额 30、当前有效 0；When A 提交；Then 已报名/有效 1/剩余 29/名单仅 1 次
  it('正常报名成功 @ac AC-1.1', async () => {
    const x = await uc.createActivity({ capacity: 30 });
    const before = await uc.getActivity(x.id);
    expect(before?.remaining).toBe(30);
    const first = await uc.register({ activityId: x.id, studentId: 'A' });
    expect(first.ok).toBe(true);
    const after = await uc.getActivity(x.id);
    expect(after?.registrations.filter((r) => r.status === '已报名')).toHaveLength(1);
    expect(after?.remaining).toBe(29);
    expect(after?.registrations.filter((r) => r.studentId === 'A' && r.status === '已报名')).toHaveLength(1);
  });

  // AC-1.2 重复提交报名
  // Given：A 已对 X 有一条有效「已报名」记录；X 未截止且剩余名额大于 0
  // When：A 再次提交对 X 的报名（含连续两次提交）
  // Then：拒绝并返回「你已报名」；有效「已报名」记录数仍为 1；
  //       有效报名总数与剩余名额均与提交前一致
  // 前置与断言全部走真实用例入口，不直接操作实体管理器

  // 连续两次提交时，第一次是正常报名（AC-1.1），第二次才触发重复判据
  // 期望值来自闸门 A1 与 PRD §4.3 的约定默认值 30，不照实现反算
  // 闸门 A3 变异预期：去掉「该学生对活动 X 是否已有有效报名」唯一性校验 → 本条变红
  // 唯一索引只是兜底，业务层须显式返回「你已报名」，不能只依赖数据库抛错
  // —— 以下为 AC-1.2 的验收测试 ——
  it('重复提交报名 @ac AC-1.2', async () => {
    const x = await uc.createActivity({ capacity: 30 });
    const first = await uc.register({ activityId: x.id, studentId: 'A' });
    expect(first.ok).toBe(true);
    const before = await uc.getActivity(x.id);
    const second = await uc.register({ activityId: x.id, studentId: 'A' });
    expect(second.ok).toBe(false);
    expect(second.message).toBe('你已报名');
    const after = await uc.getActivity(x.id);
    expect(after?.registrations.filter((r) => r.status === '已报名')).toHaveLength(1);
    expect(after?.remaining).toBe(before?.remaining);
  });

  // AC-1.3 名额已满（边界，L3）
  // Given：活动 X 名额上限 30、当前有效「已报名」记录数为 30（剩余名额 0）；
  //       学生 A 已登录且对 X 无有效报名记录；X 未截止
  // When：A 提交对活动 X 的报名
  // Then：拒绝并返回「名额已满」；X 的有效「已报名」记录数仍为 30；
  //       剩余名额保持 0 且不为负；名单中无 A
  // 前置用真实入口先报满 30 名不同学生（S01～S30），再让 A 提交
  // 30 与 29 来自闸门 A1 的约定默认值，非照代码计算
  // 剩余名额按 PRD §10 定义为「名额上限 − 有效「已报名」记录数」，不得为负；断言覆盖 Then 四项
  // 闸门 A3 变异预期：把「剩余名额 > 0」判断去掉（或 < 改成 <=）→ 本条变红；不直接塞终态对象
  // —— 以下为 AC-1.3 的验收测试 ——
  it('名额已满 @ac AC-1.3', async () => {
    const x = await uc.createActivity({ capacity: 30 });
    for (let i = 1; i <= 30; i += 1) {
      const r = await uc.register({ activityId: x.id, studentId: `S${String(i).padStart(2, '0')}` });
      expect(r.ok).toBe(true);
    }
    const before = await uc.getActivity(x.id);
    expect(before?.remaining).toBe(0);
    const res = await uc.register({ activityId: x.id, studentId: 'A' });
    expect(res.ok).toBe(false);
    expect(res.message).toBe('名额已满');
    const after = await uc.getActivity(x.id);
    expect(after?.registrations.filter((r) => r.status === '已报名')).toHaveLength(30);
    expect(after?.remaining).toBe(0);
    expect(after?.remaining).toBeGreaterThanOrEqual(0);
    expect(after?.registrations.some((r) => r.studentId === 'A')).toBe(false);
  });
});
