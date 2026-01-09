import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { MealsService } from '../meals/meals.service';
import { EmailService } from '../email/email.service';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordReset } from './entities/password-reset.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthenticatedUser, JwtPayload } from './types/user.types';
import { UserRole } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private mealsService: MealsService,
    private emailService: EmailService,
    @InjectRepository(PasswordReset)
    private passwordResetRepository: Repository<PasswordReset>,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthenticatedUser> {
    // Validate input data
    if (!registerDto.name || !registerDto.password) {
      throw new BadRequestException('Name and password are required');
    }

    // Validate that at least email or phone is provided
    if (!registerDto.email && !registerDto.phone) {
      throw new BadRequestException('Email or phone number is required');
    }

    // Validate email format if provided
    if (registerDto.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(registerDto.email)) {
        throw new BadRequestException('Invalid email format');
      }
    }

    // Validate phone format if provided (basic validation)
    if (registerDto.phone) {
      const phoneRegex = /^[\d\s\+\-\(\)]+$/;
      if (!phoneRegex.test(registerDto.phone) || registerDto.phone.length < 10) {
        throw new BadRequestException('Invalid phone number format');
      }
    }

    // Validate password strength (minimum 6 characters)
    if (registerDto.password.length < 6) {
      throw new BadRequestException(
        'Password must be at least 6 characters long',
      );
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // Build user object, only including email if provided
    const userData: any = {
      name: registerDto.name,
      password: hashedPassword,
      role: registerDto.role || UserRole.EMPLOYEE,
      defaultLunch: registerDto.defaultLunch ?? true,
      defaultSnacks: registerDto.defaultSnacks ?? true,
    };

    if (registerDto.email) {
      userData.email = registerDto.email;
    }

    if (registerDto.phone) {
      userData.phone = registerDto.phone;
    }

    const user = await this.usersService.create(userData);

    // Auto-generate meal attendances for the next 30 days
    await this.mealsService.generateInitialAttendances(user.id);

    // Send welcome email if email is provided
    if (user.email) {
      try {
        await this.emailService.sendNewEmployeeEmail(
          user.email,
          registerDto.password,
          user.name,
        );
      } catch (error) {
        console.error('Failed to send welcome email:', error);
        // Don't throw error, registration should succeed even if email fails
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...result } = user;
    return result as AuthenticatedUser;
  }

  async validateUser(
    identifier: string,
    password: string,
  ): Promise<AuthenticatedUser | null> {
    // Try to find user by email or phone
    const user = await this.usersService.findByEmailOrPhone(identifier);
    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    // Check if user is active
    if (!user.isActive) {
      return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: userPassword, ...result } = user;
    return result as AuthenticatedUser;
  }

  login(user: AuthenticatedUser): { access_token: string } {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async requestPasswordReset(
    forgotPasswordDto: ForgotPasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(forgotPasswordDto.email);

    // Always return success to prevent email enumeration
    if (!user) {
      return {
        message: 'If an account with this email exists, a password reset link has been sent.',
      };
    }

    // Generate reset token
    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // Token expires in 1 hour

    // Save password reset record
    const passwordReset = this.passwordResetRepository.create({
      token,
      userId: user.id,
      expiresAt,
    });
    await this.passwordResetRepository.save(passwordReset);

    // Send reset email
    try {
      await this.emailService.sendPasswordResetEmail(user.email, token, user.name);
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      // Still return success to prevent email enumeration
    }

    return {
      message: 'If an account with this email exists, a password reset link has been sent.',
    };
  }

  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    // Find valid reset token
    const passwordReset = await this.passwordResetRepository.findOne({
      where: { token: resetPasswordDto.token, used: false },
    });

    if (!passwordReset) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    // Check if token has expired
    if (passwordReset.expiresAt < new Date()) {
      throw new BadRequestException('Reset token has expired');
    }

    // Get user
    const user = await this.usersService.findOne(passwordReset.userId);

    // Hash new password
    const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 10);

    // Update user password
    await this.usersService.update(user.id, { password: hashedPassword });

    // Mark token as used
    passwordReset.used = true;
    await this.passwordResetRepository.save(passwordReset);

    // Send confirmation email
    try {
      await this.emailService.sendPasswordChangedEmail(user.email, user.name);
    } catch (error) {
      console.error('Failed to send password changed email:', error);
    }

    return {
      message: 'Password has been reset successfully. Please login with your new password.',
    };
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    // Get user with password
    const user = await this.usersService.findByEmailOrPhone(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, 10);

    // Update user password
    await this.usersService.update(user.id, { password: hashedPassword });

    // Send confirmation email
    try {
      await this.emailService.sendPasswordChangedEmail(user.email, user.name);
    } catch (error) {
      console.error('Failed to send password changed email:', error);
    }

    return {
      message: 'Password has been changed successfully.',
    };
  }
}
