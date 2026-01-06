import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MealAttendance } from './entities/meal-attendance.entity';
import { UsersService } from '../users/users.service';
import { addDays, format, differenceInDays } from 'date-fns';

interface UserSyncDetail {
  userId: string;
  userName: string;
  attendancesCreated: number;
}

interface SyncResult {
  synced: boolean;
  usersProcessed: number;
  attendancesCreated: number;
  details: UserSyncDetail[];
}

interface UserSyncResult {
  synced: boolean;
  lastExistingDate: string | null;
  attendancesCreated: number;
  datesCreated: string[];
}

@Injectable()
export class MealsSyncService {
  private readonly logger = new Logger(MealsSyncService.name);
  private readonly DAYS_AHEAD = 30; // Always maintain 30 days ahead

  constructor(
    @InjectRepository(MealAttendance)
    private mealsRepository: Repository<MealAttendance>,
    private usersService: UsersService,
  ) {}

  /**
   * Sync attendances for all users
   * Ensures every user has attendance records for the next 30 days
   */
  async syncAllAttendances(): Promise<SyncResult> {
    this.logger.log('Starting attendance sync for all users...');

    const users = await this.usersService.findAll();
    const details: UserSyncDetail[] = [];
    let totalAttendancesCreated = 0;

    for (const user of users) {
      const result = await this.syncUserAttendances(user.id);
      details.push({
        userId: user.id,
        userName: user.name,
        attendancesCreated: result.attendancesCreated,
      });
      totalAttendancesCreated += result.attendancesCreated;
    }

    this.logger.log(
      `Sync completed: ${users.length} users processed, ${totalAttendancesCreated} attendances created`,
    );

    return {
      synced: true,
      usersProcessed: users.length,
      attendancesCreated: totalAttendancesCreated,
      details,
    };
  }

  /**
   * Sync attendances for a specific user
   * Ensures the user has attendance records for the next 30 days
   */
  async syncUserAttendances(userId: string): Promise<UserSyncResult> {
    const user = await this.usersService.findOne(userId);
    if (!user) {
      return {
        synced: false,
        lastExistingDate: null,
        attendancesCreated: 0,
        datesCreated: [],
      };
    }

    // Find the latest attendance for this user
    const latestAttendance = await this.mealsRepository.findOne({
      where: { userId },
      order: { date: 'DESC' },
    });

    const datesToCreate: string[] = [];
    const today = new Date();
    const startDate = latestAttendance
      ? new Date(latestAttendance.date)
      : today;
    const endDate = addDays(today, this.DAYS_AHEAD);

    // Calculate days difference
    const daysDiff = differenceInDays(endDate, startDate);

    this.logger.log(
      `Syncing attendances for user ${user.email}: from ${format(startDate, 'yyyy-MM-dd')} to ${format(endDate, 'yyyy-MM-dd')}`,
    );

    // Create attendance records for missing days
    for (let i = 1; i <= daysDiff; i++) {
      const date = format(addDays(startDate, i), 'yyyy-MM-dd');
      datesToCreate.push(date);
    }

    // Bulk create attendances
    const attendances = datesToCreate.map((date) => ({
      user,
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
    }));

    if (attendances.length > 0) {
      await this.mealsRepository.save(attendances);
      this.logger.log(
        `Created ${attendances.length} attendance records for user ${user.email}`,
      );
    } else {
      this.logger.log(`No new attendances needed for user ${user.email}`);
    }

    return {
      synced: true,
      lastExistingDate: latestAttendance ? latestAttendance.date : null,
      attendancesCreated: datesToCreate.length,
      datesCreated: datesToCreate,
    };
  }

  /**
   * Daily sync cron job
   * Runs every day at midnight to ensure all users have attendance records
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleDailySync() {
    this.logger.log('=== Starting daily automated sync ===');

    try {
      const result = await this.syncAllAttendances();

      this.logger.log(
        `=== Daily sync completed: ${result.usersProcessed} users, ${result.attendancesCreated} attendances created ===`,
      );

      const usersWithNewAttendances = result.details.filter(
        (d) => d.attendancesCreated > 0,
      );

      if (usersWithNewAttendances.length > 0) {
        this.logger.log(
          `Users synced: ${usersWithNewAttendances.map((u) => u.userName).join(', ')}`,
        );
      } else {
        this.logger.log('All users already have attendances up to date');
      }
    } catch (error) {
      this.logger.error('Error during daily sync:', error);
      throw error;
    }
  }
}
