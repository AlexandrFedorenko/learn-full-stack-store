import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { Jobs, Queues } from '../jobs/queues';
import * as argon2 from 'argon2';
import type { LoginInput, RegisterInput, UserDto } from '@store/shared';
import { PrismaService } from '../prisma/prisma.service';
import { SessionMeta, TokensService } from './tokens.service';
import type { User } from '../generated/prisma/client';

export const toUserDto = (u: User): UserDto => ({
  id: u.id,
  email: u.email,
  name: u.name,
  avatarUrl: u.avatarUrl,
  role: u.role,
});

// Pre-computed hash used to keep timing constant when the email does not exist
const DUMMY_HASH = '$argon2id$v=19$m=65536,t=3,p=4$t3lDAZ6Fzwx/J+YW/I2lUg$YZsdBRAhL1sINcCDfacMyGDQg/f07fFW4wUuEVRdtjc';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    @InjectQueue(Queues.Mail) private readonly mailQueue: Queue,
  ) {}

  async register(input: RegisterInput, meta: SessionMeta) {
    const exists = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw new ConflictException('Email is already registered');

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash: await argon2.hash(input.password),
        avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(input.name)}`,
      },
    });
    await this.mailQueue.add(Jobs.Welcome, { userId: user.id }, { attempts: 3, removeOnComplete: 100 });
    return { user: toUserDto(user), tokens: await this.tokens.issue(user, meta) };
  }

  async login(input: LoginInput, meta: SessionMeta) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const ok = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, input.password).catch(() => false);
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');
    return { user: toUserDto(user), tokens: await this.tokens.issue(user, meta) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    return toUserDto(user);
  }

  async sessions(userId: string, currentId: string | null) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, userAgent: true, ip: true, createdAt: true, expiresAt: true },
    });
    return sessions.map((s) => ({ ...s, current: s.id === currentId }));
  }

  async revokeSession(userId: string, sessionId: string) {
    await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
