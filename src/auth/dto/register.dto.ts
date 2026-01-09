import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsEnum,
  IsBoolean,
} from 'class-validator';
import { UserRole } from '../../users/entities/user.entity';

export class RegisterDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email address',
    required: false,
  })
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email?: string;

  @ApiProperty({
    example: '+1234567890',
    description: 'Phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({
    example: 'John Doe',
    description: 'Full name',
  })
  @IsString()
  @MinLength(2, { message: 'Name must be at least 2 characters long' })
  name!: string;

  @ApiProperty({
    example: 'SecurePass123!',
    description: 'Password (minimum 6 characters)',
  })
  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password!: string;

  @ApiProperty({
    enum: UserRole,
    default: UserRole.EMPLOYEE,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Role must be either employee or admin' })
  role?: UserRole;

  @ApiProperty({
    description: 'Default lunch attendance setting',
    default: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  defaultLunch?: boolean;

  @ApiProperty({
    description: 'Default snacks attendance setting',
    default: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  defaultSnacks?: boolean;
}
