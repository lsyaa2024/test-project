import { DataSource } from 'typeorm';
import { Activity } from '../entities/Activity';
import { Registration } from '../entities/Registration';

export function createDataSource(database = ':memory:'): DataSource {
  return new DataSource({
    type: 'better-sqlite3',
    database,
    entities: [Activity, Registration],
    synchronize: true,
    dropSchema: false,
  });
}
