import { describe, expect, it } from 'vitest';
import {
  CreateActivitySchema,
  RegisterSchema,
  hasActiveRegistration,
  isCapacityFull,
  remainingCapacity,
} from '../../src/domain/registration-rules';

describe('报名纯规则（单元测试，不替代验收）', () => {
  it('同一学生对同一活动已有「已报名」时判为重复', () => {
    const regs = [
      { studentId: 'A', status: '已报名' },
      { studentId: 'B', status: '已取消' },
    ];
    expect(hasActiveRegistration(regs, 'A')).toBe(true);
    expect(hasActiveRegistration(regs, 'B')).toBe(false);
    expect(hasActiveRegistration(regs, 'C')).toBe(false);
  });

  it('有效报名数达到名额上限即满额，剩余名额不为负', () => {
    expect(isCapacityFull(30, 29)).toBe(false);
    expect(isCapacityFull(30, 30)).toBe(true);
    expect(isCapacityFull(0, 0)).toBe(true);
    expect(remainingCapacity(30, 0)).toBe(30);
    expect(remainingCapacity(30, 1)).toBe(29);
    expect(remainingCapacity(0, 0)).toBe(0);
    expect(remainingCapacity(30, 31)).toBe(0);
  });

  it('Zod 拒绝负数名额与空学生标识', () => {
    expect(CreateActivitySchema.safeParse({ capacity: -1 }).success).toBe(false);
    expect(CreateActivitySchema.safeParse({ capacity: 30 }).success).toBe(true);
    expect(RegisterSchema.safeParse({ activityId: 1, studentId: '' }).success).toBe(false);
    expect(RegisterSchema.safeParse({ activityId: 1, studentId: 'A' }).success).toBe(true);
  });
});
