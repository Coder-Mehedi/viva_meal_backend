import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Raw } from 'typeorm';
import { MealAttendance } from './entities/meal-attendance.entity';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { UsersService } from '../users/users.service';
import { addDays, format } from 'date-fns';
import { MealTimeLimitException } from './exceptions/meal-time-limit.exception';
import { MealActivityResponse } from './types/meal-activity.types';

@Injectable()
export class MealsService {
  // Time limits (in hours and minutes)
  private readonly LUNCH_TIME_LIMIT_HOUR = 10;
  private readonly LUNCH_TIME_LIMIT_MINUTE = 30; // 10:30 AM
  private readonly SNACKS_TIME_LIMIT_HOUR = 14;
  private readonly SNACKS_TIME_LIMIT_MINUTE = 30; // 2:30 PM

  constructor(
    @InjectRepository(MealAttendance)
    private mealsRepository: Repository<MealAttendance>,
    private usersService: UsersService,
  ) {}

  /**
   * Check if current time is past the time limit for a meal type
   */
  private checkTimeLimit(date: string, mealType: 'lunch' | 'snacks'): void {
    const now = new Date();
    const attendanceDate = new Date(date);

    // Only check time limits for today's attendance
    const today = new Date();
    const isToday =
      attendanceDate.getDate() === today.getDate() &&
      attendanceDate.getMonth() === today.getMonth() &&
      attendanceDate.getFullYear() === today.getFullYear();

    if (!isToday) {
      return; // No time limit for future/past dates
    }

    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    // Convert current time to minutes for easy comparison
    const currentTimeInMinutes = currentHour * 60 + currentMinute;
    const lunchLimitInMinutes =
      this.LUNCH_TIME_LIMIT_HOUR * 60 + this.LUNCH_TIME_LIMIT_MINUTE;
    const snacksLimitInMinutes =
      this.SNACKS_TIME_LIMIT_HOUR * 60 + this.SNACKS_TIME_LIMIT_MINUTE;

    if (mealType === 'lunch' && currentTimeInMinutes >= lunchLimitInMinutes) {
      throw new MealTimeLimitException('lunch', '10:30 AM');
    }

    if (mealType === 'snacks' && currentTimeInMinutes >= snacksLimitInMinutes) {
      throw new MealTimeLimitException('snacks', '2:30 PM');
    }
  }

  async updateAttendance(
    userId: string,
    date: string,
    updateAttendanceDto: UpdateAttendanceDto,
  ): Promise<MealAttendance> {
    // Check time limits for today's attendance
    const today = format(new Date(), 'yyyy-MM-dd');
    if (date === today) {
      // Check lunch time limit if trying to update lunch
      if (updateAttendanceDto.isLunch !== undefined) {
        this.checkTimeLimit(date, 'lunch');
      }
      // Check snacks time limit if trying to update snacks
      if (updateAttendanceDto.isSnacks !== undefined) {
        this.checkTimeLimit(date, 'snacks');
      }
    }

    const attendance = await this.mealsRepository.findOne({
      where: { userId, date },
    });

    if (!attendance) {
      // If attendance doesn't exist, create it
      const newAttendance = this.mealsRepository.create({
        userId,
        date,
        ...updateAttendanceDto,
      });
      return await this.mealsRepository.save(newAttendance);
    }

    // Update existing attendance
    Object.assign(attendance, updateAttendanceDto);
    return await this.mealsRepository.save(attendance);
  }

  async getUserAttendanceByMonth(
    userId: string,
    month: string,
  ): Promise<MealAttendance[]> {
    // month format should be YYYY-MM
    return await this.mealsRepository.find({
      where: {
        userId,
        date: Raw((alias: string) => `TO_CHAR(${alias}, 'YYYY-MM') = :month`, {
          month,
        }),
      },
      order: { date: 'ASC' },
    });
  }

  async getAttendanceByDate(date: string): Promise<MealAttendance[]> {
    return await this.mealsRepository.find({
      where: { date },
      relations: ['user'],
    });
  }

  async deleteAttendance(userId: string, date: string): Promise<void> {
    const attendance = await this.mealsRepository.findOne({
      where: { userId, date },
    });

    if (!attendance) {
      throw new NotFoundException(`Attendance not found for user on ${date}`);
    }

    await this.mealsRepository.remove(attendance);
  }

  async getMealActivity(startDate: string, days: number): Promise<MealActivityResponse[]> {
    const endDate = format(
      addDays(new Date(startDate), days - 1),
      'yyyy-MM-dd',
    );

    // Get all users
    const users = await this.usersService.findAll();

    // Get all attendances for the date range in a single optimized query
    const attendances = await this.mealsRepository.find({
      where: {
        date: Between(startDate, endDate),
      },
      order: { userId: 'ASC', date: 'ASC' },
    });

    // Create a map for O(1) lookup instead of nested loops
    const attendanceMap = new Map<string, MealAttendance>();
    attendances.forEach((att) => {
      attendanceMap.set(`${att.userId}-${att.date}`, att);
    });

    // Build the response structure
    const result: MealActivityResponse[] = users.map((user) => {
      const employeeDetails = [];

      // Generate all dates in the range
      for (let i = 0; i < days; i++) {
        const currentDate = format(
          addDays(new Date(startDate), i),
          'yyyy-MM-dd',
        );
        const attendance = attendanceMap.get(`${user.id}-${currentDate}`);

        const mealData = [
          {
            meal_type: 1, // Lunch
            meal_status: [
              {
                status: attendance?.isLunch || false,
                guest_count: attendance?.lunchGuestCount || 0,
                penalty: attendance?.lunchPenalty || false,
                penaltyScore: attendance?.lunchPenaltyScore || 0,
              },
            ],
          },
          {
            meal_type: 2, // Snacks
            meal_status: [
              {
                status: attendance?.isSnacks || false,
                guest_count: attendance?.snacksGuestCount || 0,
                penalty: attendance?.snacksPenalty || false,
                penaltyScore: attendance?.snacksPenaltyScore || 0,
              },
            ],
          },
        ];

        employeeDetails.push({
          date: currentDate,
          holiday: false, // TODO: Implement holiday checking
          meal: mealData,
        });
      }

      return {
        employee_id: user.id,
        employee_name: user.name,
        employee_details: employeeDetails,
      };
    });

    return result;
  }

  /**
   * Auto-generate attendance records for the next 30 days for a new user
   */
  async generateInitialAttendances(userId: string): Promise<void> {
    const user = await this.usersService.findOne(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const startDate = new Date();
    const attendances: MealAttendance[] = [];

    // Generate attendance for next 30 days
    for (let i = 0; i < 30; i++) {
      const date = format(addDays(startDate, i), 'yyyy-MM-dd');

      const attendance = this.mealsRepository.create({
        userId,
        date,
        isLunch: user.defaultLunch,
        isSnacks: user.defaultSnacks,
        lunchGuestCount: 0,
        snacksGuestCount: 0,
        lunchPenalty: false,
        lunchPenaltyScore: 0,
        snacksPenalty: false,
        snacksPenaltyScore: 0,
      });

      attendances.push(attendance);
    }

    await this.mealsRepository.save(attendances);
  }

  /**
   * Generate attendance records for a specific date range
   * Useful for extending existing attendances
   */
  async generateAttendancesForDateRange(
    userId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    const user = await this.usersService.findOne(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const attendances: MealAttendance[] = [];
    let currentDate = startDate;

    while (currentDate <= endDate) {
      const dateString = format(currentDate, 'yyyy-MM-dd');

      // Check if attendance already exists for this date
      const existing = await this.mealsRepository.findOne({
        where: { userId, date: dateString },
      });

      if (!existing) {
        const attendance = this.mealsRepository.create({
          userId,
          date: dateString,
          isLunch: user.defaultLunch,
          isSnacks: user.defaultSnacks,
          lunchGuestCount: 0,
          snacksGuestCount: 0,
          lunchPenalty: false,
          lunchPenaltyScore: 0,
          snacksPenalty: false,
          snacksPenaltyScore: 0,
        });

        attendances.push(attendance);
      }

      currentDate = addDays(currentDate, 1);
    }

    if (attendances.length > 0) {
      await this.mealsRepository.save(attendances);
    }
  }
}
