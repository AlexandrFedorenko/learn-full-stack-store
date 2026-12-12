import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { AppConfig } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AccessPayload } from '../common/guards/jwt-auth.guard';
import type { User } from '../generated/prisma/client';

export interface IssuedTokens {
  accessToken: string;
  accessExpiresAt: Date;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface SessionMeta {
  userAgent?: string;
  ip?: string;
}

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

/**
 * Access token: short-lived JWT.
 * Refresh token: opaque random string, stored hashed, rotated on each use.
 * Re-using an already rotated refresh token revokes the whole session family
 * (classic refresh-token-theft detection).
 */
@Injectable()
export class TokensService {
  private readonly logger = new Logger(TokensService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
  ) {}

  async issue(user: Pick<User, 'id' | 'email' | 'name' | 'role'>, meta: SessionMeta, family: string = randomUUID()) {
    const payload: AccessPayload = { sub: user.id, email: user.email, name: user.name, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);
    const { exp } = this.jwt.decode<{ exp: number }>(accessToken);

    const refreshToken = randomBytes(48).toString('base64url');
    const refreshExpiresAt = new Date(Date.now() + this.config.get('REFRESH_TTL_DAYS') * 86_400_000);
    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        family,
        userAgent: meta.userAgent?.slice(0, 255),
        ip: meta.ip,
        expiresAt: refreshExpiresAt,
      },
    });

    return { accessToken, accessExpiresAt: new Date(exp * 1000), refreshToken, refreshExpiresAt } satisfies IssuedTokens;
  }

  async rotate(refreshToken: string, meta: SessionMeta) {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: sha256(refreshToken) },
      include: { user: true },
    });
    if (!session) throw new UnauthorizedException('Invalid refresh token');

    if (session.revokedAt) {
      // Token reuse → likely stolen. Kill every session in this family.
      this.logger.warn(`Refresh token reuse detected for user ${session.userId}, revoking family`);
      await this.prisma.session.updateMany({
        where: { family: session.family, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (session.expiresAt < new Date()) throw new UnauthorizedException('Refresh token expired');

    // Conditional update guards against two concurrent refreshes with the same token
    const { count } = await this.prisma.session.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) throw new UnauthorizedException('Refresh token already used');

    const tokens = await this.issue(session.user, meta, session.family);
    return { user: session.user, tokens };
  }

  async revoke(refreshToken: string) {
    await this.prisma.session.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Short-lived token used only for the Socket.IO handshake */
  signSocketToken(user: { id: string; role: string }) {
    return this.jwt.signAsync({ sub: user.id, role: user.role, typ: 'ws' }, { expiresIn: '2m' });
  }

  currentSessionId(refreshToken: string | undefined) {
    if (!refreshToken) return null;
    return this.prisma.session
      .findUnique({ where: { tokenHash: sha256(refreshToken) }, select: { id: true } })
      .then((s) => s?.id ?? null);
  }
}
