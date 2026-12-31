import Fastify from 'fastify';
import { createDataSource } from './infra/data-source';

export async function createApp(database = ':memory:') {
  const ds = createDataSource(database);
  await ds.initialize();
  const app = Fastify();
  // 本轮路由将在验收测试之后按红→绿逐步注册，此处不放业务判断
  app.addHook('onClose', async () => {
    await ds.destroy();
  });
  return app;
}
