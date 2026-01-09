import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST') || 'smtp.mailgun.org',
      port: parseInt(this.configService.get('SMTP_PORT') as string) || 587,
      secure: this.configService.get('SMTP_SECURE') === 'true',
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASSWORD'),
      },
    });
  }

  async sendPasswordResetEmail(email: string, token: string, name: string) {
    const resetUrl = `${this.configService.get('FRONTEND_URL') || 'http://localhost:3001'}/reset-password?token=${token}`;

    const mailData = {
      from: this.configService.get('SMTP_FROM') || 'VivaMeal <noreply@vivameal.com>',
      to: email,
      subject: 'Password Reset Request - VivaMeal',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button {
              display: inline-block;
              padding: 12px 24px;
              background-color: #4CAF50;
              color: white;
              text-decoration: none;
              border-radius: 4px;
              margin: 20px 0;
            }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Password Reset Request</h2>
            <p>Hi ${name},</p>
            <p>You recently requested to reset your password for your VivaMeal account.</p>
            <p>Click the button below to reset your password:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p>Or copy and paste this link into your browser:</p>
            <p>${resetUrl}</p>
            <p><strong>This link will expire in 1 hour.</strong></p>
            <p>If you didn't request a password reset, please ignore this email.</p>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} VivaMeal. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailData);
      this.logger.log(
        `Password reset email sent to ${email}: ${info.messageId}`,
      );
      return info;
    } catch (error) {
      this.logger.error(
        `Failed to send password reset email to ${email}:`,
        error,
      );
      throw error;
    }
  }

  async sendPasswordChangedEmail(email: string, name: string) {
    const mailData = {
      from: this.configService.get('SMTP_FROM') || 'VivaMeal <noreply@vivameal.com>',
      to: email,
      subject: 'Password Changed Successfully - VivaMeal',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Password Changed Successfully</h2>
            <p>Hi ${name},</p>
            <p>Your password for VivaMeal has been changed successfully.</p>
            <p>If you didn't make this change, please contact our support team immediately.</p>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} VivaMeal. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailData);
      this.logger.log(
        `Password changed email sent to ${email}: ${info.messageId}`,
      );
      return info;
    } catch (error) {
      this.logger.error(
        `Failed to send password changed email to ${email}:`,
        error,
      );
      throw error;
    }
  }

  async sendNewEmployeeEmail(email: string, password: string, name: string) {
    const loginUrl = `${this.configService.get('FRONTEND_URL') || 'http://localhost:3001'}/login`;

    const mailData = {
      from: this.configService.get('SMTP_FROM') || 'VivaMeal <noreply@vivameal.com>',
      to: email,
      subject: 'Welcome to VivaMeal - Your Account Credentials',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button {
              display: inline-block;
              padding: 12px 24px;
              background-color: #4CAF50;
              color: white;
              text-decoration: none;
              border-radius: 4px;
              margin: 20px 0;
            }
            .password { background-color: #f4f4f4; padding: 10px; border-radius: 4px; font-family: monospace; }
            .footer { margin-top: 30px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Welcome to VivaMeal!</h2>
            <p>Hi ${name},</p>
            <p>Your account has been created. Here are your login credentials:</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Password:</strong> <span class="password">${password}</span></p>
            <p>Please log in and change your password immediately for security.</p>
            <a href="${loginUrl}" class="button">Login to VivaMeal</a>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} VivaMeal. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailData);
      this.logger.log(`New employee email sent to ${email}: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error(
        `Failed to send new employee email to ${email}:`,
        error,
      );
      throw error;
    }
  }
}
