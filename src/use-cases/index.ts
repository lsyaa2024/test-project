import type { DataSource } from 'typeorm';
import { Activity } from '../entities/Activity';
import { Registration } from '../entities/Registration';
import { createDataSource } from '../infra/data-source';
import {
  ACTIVE_STATUS,
  CreateActivitySchema,
  RegisterSchema,
  hasActiveRegistration,
  isCapacityFull,
  remainingCapacity,
} from '../domain/registration-rules';

export interface ActivityView {
  id: number;
  capacity: number;
  remaining: number;
  registrations: Array<{ studentId: string; status: string }>;
}

export interface RegisterResult {
  ok: boolean;
  message?: string;
  activity?: ActivityView;
}

export interface UseCases {
  createActivity(input: { capacity: number }): Promise<ActivityView>;
  register(input: { activityId: number; studentId: string }): Promise<RegisterResult>;
  getActivity(activityId: number): Promise<ActivityView | null>;
  close(): Promise<void>;
}

async function toView(ds: DataSource, activity: Activity): Promise<ActivityView> {
  const repo = ds.getRepository(Registration);
  const regs = await repo.find({ where: { activityId: activity.id }, order: { id: 'ASC' } });
  const activeCount = regs.filter((r) => r.status === ACTIVE_STATUS).length;
  return {
    id: activity.id,
    capacity: activity.capacity,
    remaining: remainingCapacity(activity.capacity, activeCount),
    registrations: regs.map((r) => ({ studentId: r.studentId, status: r.status })),
  };
}

export async function createUseCases(database = ':memory:'): Promise<UseCases> {
  const ds = createDataSource(database);
  await ds.initialize();

  return {
    async createActivity(input: { capacity: number }): Promise<ActivityView> {
      const data = CreateActivitySchema.parse(input);
      const repo = ds.getRepository(Activity);
      const saved = await repo.save(repo.create({ capacity: data.capacity }));
      return toView(ds, saved);
    },

    async register(input: { activityId: number; studentId: string }): Promise<RegisterResult> {
      const data = RegisterSchema.parse(input);
      const activityRepo = ds.getRepository(Activity);
      const activity = await activityRepo.findOneBy({ id: data.activityId });
      if (!activity) return { ok: false, message: '活动不存在' };

      const regRepo = ds.getRepository(Registration);
      const regs = await regRepo.find({ where: { activityId: activity.id } });
      const activeCount = regs.filter((r) => r.status === ACTIVE_STATUS).length;

      if (isCapacityFull(activity.capacity, activeCount)) {
        return { ok: false, message: '名额已满' };
      }
      if (hasActiveRegistration(regs, data.studentId)) {
        return { ok: false, message: '你已报名' };
      }

      await regRepo.save(regRepo.create({
        activityId: activity.id,
        studentId: data.studentId,
        status: ACTIVE_STATUS,
      }));
      return { ok: true, activity: await toView(ds, activity) };
    },

    async getActivity(activityId: number): Promise<ActivityView | null> {
      const activity = await ds.getRepository(Activity).findOneBy({ id: activityId });
      if (!activity) return null;
      return toView(ds, activity);
    },

    async close(): Promise<void> {
      await ds.destroy();
    },
  };
}
