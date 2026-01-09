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
import { User } from '../../users/entities/user.entity';
import { FoodTag } from './food-tag.entity';

export enum MealType {
  LUNCH = 'lunch',
  SNACKS = 'snacks',
}

@Entity('menus')
export class Menu {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({
    type: 'enum',
    enum: MealType,
  })
  type!: MealType;

  @Column({ type: 'date' })
  date!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @ManyToMany(() => FoodTag, (foodTag) => foodTag.id, { cascade: true })
  @JoinTable({
    name: 'menu_food_tags',
    joinColumn: { name: 'menuId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'foodTagId', referencedColumnName: 'id' },
  })
  foodTags!: FoodTag[];

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdBy' })
  createdBy!: User;

  @Column({ nullable: true })
  createdById!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
