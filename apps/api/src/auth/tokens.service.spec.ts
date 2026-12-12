import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash } from 'node:crypto';
import { TokensService } from './tokens.service';

const sha = (v: string) => createHash('sha256').update(v).digest('hex');

/** In-memory stand-in for the Session table */
function fakePrisma() {
  const sessions: any[] = [];
  const user = { id: 'u1', email: 'a@b.c', name: 'A', role: 'USER' };
  return {
    sessions,
    session: {
      create: jest.fn(async ({ data }) => {
        const s = { id: `s${sessions.length + 1}`, revokedAt: null, ...data };
        sessions.push(s);
        return s;
      }),
      findUnique: jest.fn(async ({ where }) => {
        const s = sessions.find((x) => x.tokenHash === where.tokenHash);
        return s ? { ...s, user } : null;
      }),
      updateMany: jest.fn(async ({ where, data }) => {
        const hits = sessions.filter(
          (s) =>
            (where.id ? s.id === where.id : true) &&
            (where.family ? s.family === where.family : true) &&
            (where.tokenHash ? s.tokenHash === where.tokenHash : true) &&
            (where.revokedAt === null ? s.revokedAt === null : true),
        );
        hits.forEach((s) => Object.assign(s, data));
        return { count: hits.length };
      }),
    },
  };
}

describe('TokensService', () => {
  const config = { get: (k: string) => ({ REFRESH_TTL_DAYS: 7 })[k] } as any;
  const jwt = new JwtService({ secret: 'x'.repeat(32), signOptions: { expiresIn: '15m' } });
  const user = { id: 'u1', email: 'a@b.c', name: 'A', role: 'USER' as const };

  it('stores only a hash of the refresh token', async () => {
    const prisma = fakePrisma();
    const svc = new TokensService(prisma as any, jwt, config);
    const t = await svc.issue(user, {});
    expect(prisma.sessions[0].tokenHash).toBe(sha(t.refreshToken));
    expect(JSON.stringify(prisma.sessions)).not.toContain(t.refreshToken);
  });

  it('rotates: old token is revoked, new one shares the family', async () => {
    const prisma = fakePrisma();
    const svc = new TokensService(prisma as any, jwt, config);
    const first = await svc.issue(user, {});
    const { tokens } = await svc.rotate(first.refreshToken, {});
    expect(tokens.refreshToken).not.toBe(first.refreshToken);
    expect(prisma.sessions[0].revokedAt).toBeInstanceOf(Date);
    expect(prisma.sessions[1].family).toBe(prisma.sessions[0].family);
  });

  it('detects reuse of a rotated token and revokes the whole family', async () => {
    const prisma = fakePrisma();
    const svc = new TokensService(prisma as any, jwt, config);
    const first = await svc.issue(user, {});
    await svc.rotate(first.refreshToken, {}); // legit rotation
    await expect(svc.rotate(first.refreshToken, {})).rejects.toBeInstanceOf(UnauthorizedException); // attacker replays
    expect(prisma.sessions.every((s) => s.revokedAt)).toBe(true);
  });

  it('rejects unknown tokens', async () => {
    const svc = new TokensService(fakePrisma() as any, jwt, config);
    await expect(svc.rotate('nope', {})).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
