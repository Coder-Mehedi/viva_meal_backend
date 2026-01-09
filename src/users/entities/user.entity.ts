import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Department } from '../../departments/entities/department.entity';
import { FoodTag } from '../../menus/entities/food-tag.entity';

export enum UserRole {
  EMPLOYEE = 'employee',
  ADMIN = 'admin',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, nullable: true })
  email!: string;

  @Column({ nullable: true })
  phone!: string;

  @Column()
  name!: string;

  @Column()
  password!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.EMPLOYEE,
  })
  role!: UserRole;

  @Column({ default: true })
  defaultLunch!: boolean;

  @Column({ default: true })
  defaultSnacks!: boolean;

  @Column({ default: true })
  isActive!: boolean;

  @ManyToOne(() => Department, { nullable: true })
  @JoinColumn({ name: 'departmentId' })
  department!: Department;

  @Column({ nullable: true })
  departmentId!: string;

  @ManyToMany(() => FoodTag, { cascade: true })
  @JoinTable({
    name: 'user_aversions',
    joinColumn: { name: 'userId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'foodTagId', referencedColumnName: 'id' },
  })
  aversions!: FoodTag[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
