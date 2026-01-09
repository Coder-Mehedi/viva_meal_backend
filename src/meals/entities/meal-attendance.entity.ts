import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('meal_attendances')
@Unique(['userId', 'date'])
@Index(['userId', 'date'])
export class MealAttendance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column()
  userId!: string;

  @Column({ type: 'date' })
  date!: string;

  @Column({ default: false })
  isLunch!: boolean;

  @Column({ default: false })
  isSnacks!: boolean;

  @Column({ default: 0 })
  lunchGuestCount!: number;

  @Column({ default: 0 })
  snacksGuestCount!: number;

  @Column({ default: false })
  lunchPenalty!: boolean;

  @Column({ default: 0 })
  lunchPenaltyScore!: number;

  @Column({ default: false })
  snacksPenalty!: boolean;

  @Column({ default: 0 })
  snacksPenaltyScore!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
