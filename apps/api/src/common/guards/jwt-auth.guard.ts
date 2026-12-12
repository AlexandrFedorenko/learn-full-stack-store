import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AuthUser, IS_PUBLIC } from '../decorators/auth.decorators';
import { ACCESS_COOKIE } from '../../auth/cookies';

export interface AccessPayload {
  sub: string;
  email: string;
  name: string;
  role: AuthUser['role'];
}

export function extractAccessToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return req.cookies?.[ACCESS_COOKIE];
}

/** Global guard: verifies the access JWT (cookie or Bearer) */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const token = extractAccessToken(req);

    if (token) {
      try {
        const p = await this.jwt.verifyAsync<AccessPayload & { typ?: string }>(token);
        if (p.typ) throw new Error('Not an access token');
        req.user = { id: p.sub, email: p.email, name: p.name, role: p.role };
      } catch {
        if (!isPublic) throw new UnauthorizedException('Access token expired or invalid');
      }
    }
    if (!req.user && !isPublic) throw new UnauthorizedException('You must be logged in');
    return true;
  }
}
