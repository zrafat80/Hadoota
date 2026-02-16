import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcryptjs';
import { User } from '../users/entities/user.entity';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private mailerService: MailerService,
  ) {}

  async signIn(
    usernameOrEmail: string,
    password: string,
  ): Promise<{ token: string; user: User }> {
    if (!usernameOrEmail || !password) {
      throw new UnauthorizedException(
        'Username/email and password are required',
      );
    }

    const condition = usernameOrEmail.includes('@')
      ? { email: usernameOrEmail }
      : { username: usernameOrEmail };

    // ✅ FIX: Load 'roles' relation
    const user = await this.usersService.findOneByCondition(condition, ['roles']);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const match = await compare(password, user.password);
    if (!match) {
      throw new UnauthorizedException('Incorrect password');
    }

    if (user.isBlocked) {
      throw new UnauthorizedException('User is blocked');
    }

    // ✅ Ensure roles exist before mapping
    const roleIds = user.roles?.map((role) => role.id) || [];

    const payload = {
      sub: user.id,
      username: user.username,
      email: user.email,
      roleIds: roleIds,
      branchId: user.branchId,
    };

    delete user.password;
    user.roleIds = payload.roleIds;
    delete user.roles;

    return {
      token: await this.jwtService.signAsync(payload),
      user: user,
    };
  }

  async createPasswordResetToken(email: string) {
    // Check the existence of the user
    const user = await this.usersService.findOneByCondition({ email });
    if (!user) {
      throw new UnauthorizedException('User email is not found!');
    }

    // Create a reset token
    const payload = { sub: user.id, purpose: 'password-reset' };
    const resetToken = await this.jwtService.signAsync(payload, {
      expiresIn: '15m',
      secret: 'reset-password-secret', // Use a different secret for reset tokens
    });

    return resetToken;
  }
  async forgotPassword(email: string) {
    // 1. Generate reset token
    const resetToken = await this.createPasswordResetToken(email);

    // 2. Check FRONTEND_URL
    if (!process.env.FRONTEND_URL) {
      throw new Error('FRONTEND_URL environment variable is not set');
    }

    // 3. Build reset link
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    // 4. HTML email body (clickable link)
    const htmlMessage = `
<html>
  <body style="font-family: Arial, sans-serif; line-height: 1.5; color: #333;">
    <p>Click the link below to reset your password (expires in 15 minutes):</p>
    <p>
      <a href="${resetLink}" 
         target="_blank" 
         style="display: inline-block; padding: 10px 15px; background-color: #1a73e8; color: white; text-decoration: none; border-radius: 4px;">
        Reset your password
      </a>
    </p>
    <p>If the button above doesn't work, copy and paste this URL into your browser:</p>
    <p style="word-break: break-all;">${resetLink}</p>
  </body>
</html>
`;
    // 5. Send email using MailerService
    await this.mailerService.sendMail({
      to: email,
      subject: 'Reset Your Password',
      text: `Click the link to reset your password (expires in 15 minutes): \n${resetLink}`,
      html: htmlMessage,
    });

    return { message: 'Password reset email sent successfully' };
  }

  async resetPassword(token: string, newPassword: string) {
    try {
      // Verify the token
      const { sub: userId, purpose } = await this.jwtService.verifyAsync(
        token,
        {
          secret: 'reset-password-secret', // Use the same secret used to sign the reset token
        },
      );
      if (purpose !== 'password-reset') {
        throw new UnauthorizedException('Invalid reset token');
      }

      // Update the user's password
      await this.usersService.update(+userId, {
        password: newPassword,
      });
    } catch (error) {
      throw new UnauthorizedException(
        'Invalid or expired reset token' + error.message,
      );
    }
  }
}