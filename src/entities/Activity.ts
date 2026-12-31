import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('activities')
export class Activity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('integer')
  capacity!: number;
}
