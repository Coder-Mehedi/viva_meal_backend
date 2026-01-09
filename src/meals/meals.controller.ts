import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { MealsService } from './meals.service';
import {
  UpdateAttendanceDto,
  UpdateAttendanceAdminDto,
} from './dto/update-attendance.dto';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { AuthenticatedUser } from '../auth/types/user.types';

interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

@ApiTags('meals')
@Controller('meals')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  @Put('attendance/:date')
  @ApiOperation({
    summary: 'Update meal attendance for a specific date',
    description:
      'System auto-creates attendances. Users can update meal status and guest counts.',
  })
  @ApiResponse({ status: 200, description: 'Attendance updated successfully' })
  @ApiResponse({ status: 403, description: 'Time limit exceeded for today' })
  async updateAttendance(
    @Request() req: AuthenticatedRequest,
    @Param('date') date: string,
    @Body() updateAttendanceDto: UpdateAttendanceDto,
  ) {
    return this.mealsService.updateAttendance(
      req.user.id,
      date,
      updateAttendanceDto,
    );
  }

  @Get('attendance')
  @ApiOperation({
    summary: 'Get current user meal attendance for a specific month',
    description:
      'Returns all attendance records for the specified month (format: YYYY-MM)',
  })
  @ApiQuery({
    name: 'month',
    required: true,
    type: String,
    description: 'Month in YYYY-MM format',
    example: '2026-01',
  })
  @ApiResponse({ status: 200, description: 'List of attendance records' })
  async getMyAttendance(
    @Request() req: AuthenticatedRequest,
    @Query('month') month: string,
  ) {
    return this.mealsService.getUserAttendanceByMonth(req.user.id, month);
  }

  @Get('attendance/:date')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Get all users attendance for a specific date (Admin only)',
  })
  @ApiResponse({ status: 200, description: 'List of all users attendance' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin access required',
  })
  async getAttendanceByDate(@Param('date') date: string) {
    return this.mealsService.getAttendanceByDate(date);
  }

  @Delete('attendance/:date')
  @ApiOperation({
    summary: 'Delete meal attendance for a specific date',
  })
  @ApiResponse({ status: 200, description: 'Attendance deleted successfully' })
  @ApiResponse({ status: 404, description: 'Attendance not found' })
  async deleteAttendance(
    @Request() req: AuthenticatedRequest,
    @Param('date') date: string,
  ) {
    await this.mealsService.deleteAttendance(req.user.id, date);
    return { message: 'Attendance deleted successfully', date };
  }

  @Put('admin/attendance/:userId/:date')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Update any user attendance including penalties (Admin only)',
    description:
      'Admin can update any user attendance including penalty fields',
  })
  @ApiResponse({ status: 200, description: 'Attendance updated successfully' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin access required',
  })
  async updateAttendanceAsAdmin(
    @Param('userId') userId: string,
    @Param('date') date: string,
    @Body() updateAttendanceDto: UpdateAttendanceAdminDto,
  ) {
    return this.mealsService.updateAttendance(
      userId,
      date,
      updateAttendanceDto,
    );
  }

  @Get('activity')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({
    summary: 'Get meal activity for all users within a date range (Admin only)',
    description: 'Returns comprehensive meal activity data for all employees',
  })
  @ApiQuery({
    name: 'start',
    required: true,
    type: String,
    description: 'Start date in YYYY-MM-DD format',
    example: '2026-01-04',
  })
  @ApiQuery({
    name: 'days',
    required: true,
    type: Number,
    description: 'Number of days from start date',
    example: 7,
  })
  @ApiResponse({ status: 200, description: 'Meal activity data' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin access required',
  })
  async getMealActivity(
    @Query('start') start: string,
    @Query('days') days: string,
  ) {
    return this.mealsService.getMealActivity(start, parseInt(days));
  }
}
