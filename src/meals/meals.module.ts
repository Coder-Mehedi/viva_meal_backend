import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MealsService } from './meals.service';
import { MealsSyncService } from './meals-sync.service';
import { MealsController } from './meals.controller';
import { MealAttendance } from './entities/meal-attendance.entity';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([MealAttendance]), UsersModule],
  controllers: [MealsController],
  providers: [MealsService, MealsSyncService],
  exports: [MealsService, MealsSyncService],
})
export class MealsModule {}
