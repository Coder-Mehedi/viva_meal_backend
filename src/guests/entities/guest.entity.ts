import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { MealAttendance } from '../../meals/entities/meal-attendance.entity';

export enum MealType {
  LUNCH = 'lunch',
  SNACKS = 'snacks',
}

@Entity('guests')
export class Guest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column()
  phone!: string;

  @Column()
  purpose!: string; // purpose of visit

  @Column({
    type: 'enum',
    enum: MealType,
  })
  mealType!: MealType; // 'lunch' or 'snacks'

  @Column({ type: 'date' })
  date!: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'invitedBy' })
  invitedBy!: User;

  @Column({ nullable: true })
  invitedById!: string;

  @ManyToOne(() => MealAttendance, { nullable: true })
  @JoinColumn({ name: 'mealAttendanceId' })
  mealAttendance?: MealAttendance;

  @Column({ nullable: true })
  mealAttendanceId?: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
