import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { jwtConstants } from './constants';
import { Request } from 'express';
import { Reflector } from '@nestjs/core';
import {
  IS_PUBLIC_KEY,
  IS_NORMAL_USER_KEY,
  IS_ADMIN_KEY,
} from 'src/auth/auth.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // 1. Check Public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // 2. JWT Verification
    const token = this.extractTokenFromHeader(request);
    if (!token) throw new UnauthorizedException('Missing token');

    let user: any;
    try {
      user = await this.jwtService.verifyAsync(token, { secret: jwtConstants.secret });
      request['user'] = user;
    } catch {
      throw new UnauthorizedException();
    }

    // 3. Get Role Metadata
    const isAdminRoute = this.reflector.getAllAndOverride<boolean>(IS_ADMIN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const isNormalRoute = this.reflector.getAllAndOverride<boolean>(IS_NORMAL_USER_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const userRoles = user.roleIds || [];
    const isAdminUser = userRoles.includes(1);

    // 4. LOGIC: Permission Check
    
    // If BOTH decorators are present, allow if user is Admin OR Normal User
    if (isAdminRoute && isNormalRoute) {
       // Since everyone is either an Admin or a Normal User in your logic, 
       // just return true as long as they are authenticated.
       return true; 
    }

    // If only AdminOnly is present
    if (isAdminRoute && !isAdminUser) {
      throw new ForbiddenException('Admin only');
    }

    // If only NormalUser is present
    if (isNormalRoute && isAdminUser) {
      throw new ForbiddenException('Normal users only');
    }

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}