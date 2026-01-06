import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsBoolean } from 'class-validator';

export class CreateAttendanceDto {
  @ApiProperty({
    description: 'Date in YYYY-MM-DD format',
    example: '2026-01-15',
  })
  @IsDateString({}, { message: 'Date must be in valid YYYY-MM-DD format' })
  date!: string;

  @ApiProperty({
    description: 'Whether the user will have lunch',
    example: true,
  })
  @IsBoolean({ message: 'isLunch must be a boolean' })
  isLunch!: boolean;

  @ApiProperty({
    description: 'Whether the user will have snacks',
    example: false,
  })
  @IsBoolean({ message: 'isSnacks must be a boolean' })
  isSnacks!: boolean;
}
