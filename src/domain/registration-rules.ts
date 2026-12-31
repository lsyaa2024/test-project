import { z } from 'zod';

export const ACTIVE_STATUS = '已报名';

export const CreateActivitySchema = z.object({
  capacity: z.number().int().nonnegative(),
});

export const RegisterSchema = z.object({
  activityId: z.number().int().positive(),
  studentId: z.string().min(1).max(50),
});

export type RegistrationStatusRow = { studentId: string; status: string };

export function hasActiveRegistration(
  regs: RegistrationStatusRow[],
  studentId: string,
): boolean {
  return regs.some((r) => r.status === ACTIVE_STATUS && r.studentId === studentId);
}

export function isCapacityFull(capacity: number, activeCount: number): boolean {
  return activeCount >= capacity;
}

export function remainingCapacity(capacity: number, activeCount: number): number {
  return Math.max(0, capacity - activeCount);
}
