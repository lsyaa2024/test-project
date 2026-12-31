import { Entity, PrimaryGeneratedColumn, Column, Index } from 'typeorm';

@Entity('registrations')
@Index(['activityId', 'studentId', 'status'], { unique: true })
export class Registration {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('integer')
  activityId!: number;

  @Column('varchar', { length: 50 })
  studentId!: string;

  @Column('varchar', { length: 20 })
  status!: string;
}
