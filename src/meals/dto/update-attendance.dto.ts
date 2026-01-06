import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsBoolean, IsInt, Min } from 'class-validator';

/**
 * DTO for employees to update their own attendance
 * Only allows updating meal status and guest counts
 */
export class UpdateAttendanceDto {
  @ApiProperty({
    description: 'Whether the user will have lunch',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isLunch?: boolean;

  @ApiProperty({
    description: 'Whether the user will have snacks',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isSnacks?: boolean;

  @ApiProperty({
    description: 'Number of guests for lunch',
    example: 0,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Guest count must be an integer' })
  @Min(0, { message: 'Guest count cannot be negative' })
  lunchGuestCount?: number;

  @ApiProperty({
    description: 'Number of guests for snacks',
    example: 0,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Guest count must be an integer' })
  @Min(0, { message: 'Guest count cannot be negative' })
  snacksGuestCount?: number;
}

/**
 * DTO for admins to update attendance including penalties
 */
export class UpdateAttendanceAdminDto extends UpdateAttendanceDto {
  @ApiProperty({
    description: 'Whether there is a lunch penalty',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  lunchPenalty?: boolean;

  @ApiProperty({
    description: 'Lunch penalty score',
    example: 0,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Penalty score must be an integer' })
  @Min(0, { message: 'Penalty score cannot be negative' })
  lunchPenaltyScore?: number;

  @ApiProperty({
    description: 'Whether there is a snacks penalty',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  snacksPenalty?: boolean;

  @ApiProperty({
    description: 'Snacks penalty score',
    example: 0,
    required: false,
  })
  @IsOptional()
  @IsInt({ message: 'Penalty score must be an integer' })
  @Min(0, { message: 'Penalty score cannot be negative' })
  snacksPenaltyScore?: number;
}
