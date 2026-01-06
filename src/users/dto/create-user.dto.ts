import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsEnum,
  IsBoolean,
} from 'class-validator';
import { UserRole } from '../entities/user.entity';

export class CreateUserDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email!: string;

  @ApiProperty({ example: 'John Doe', required: false })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Name must be at least 2 characters long' })
  name?: string;

  @ApiProperty({ example: 'SecurePass123!' })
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
