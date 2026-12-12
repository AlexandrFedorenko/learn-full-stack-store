import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AppConfig } from '../config/app-config.service';
import { AuthUser, CurrentUser, Public } from '../common/decorators/auth.decorators';
import { LoginDto, RegisterDto } from '../common/zod';
import { AuthService } from './auth.service';
import { TokensService } from './tokens.service';
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies } from './cookies';

const meta = (req: Request) => ({ userAgent: req.headers['user-agent'], ip: req.ip });

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokensService,
    private readonly config: AppConfig,
  ) {}

  private get secure() {
    return this.config.get('COOKIE_SECURE');
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.auth.register(dto, meta(req));
    setAuthCookies(res, tokens, this.secure);
    return user;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { user, tokens } = await this.auth.login(dto, meta(req));
    setAuthCookies(res, tokens, this.secure);
    return user;
  }

  /** Rotates the refresh token (cookie). Called by the Next.js middleware when the access token expires. */
  @Public()
  @HttpCode(200)
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw new UnauthorizedException('No refresh token');
    try {
      const { user, tokens } = await this.tokens.rotate(token, meta(req));
      setAuthCookies(res, tokens, this.secure);
      return { id: user.id, role: user.role };
    } catch (e) {
      clearAuthCookies(res, this.secure);
      throw e;
    }
  }

  @Public()
  @HttpCode(204)
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (token) await this.tokens.revoke(token);
    clearAuthCookies(res, this.secure);
  }

  @ApiCookieAuth()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @ApiCookieAuth()
  @Get('sessions')
  async sessions(@CurrentUser() user: AuthUser, @Req() req: Request) {
    return this.auth.sessions(user.id, await this.tokens.currentSessionId(req.cookies?.[REFRESH_COOKIE]));
  }

  @ApiCookieAuth()
  @HttpCode(204)
  @Delete('sessions/:id')
  revokeSession(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.auth.revokeSession(user.id, id);
  }

  @ApiCookieAuth()
  @Post('socket-token')
  async socketToken(@CurrentUser() user: AuthUser) {
    return { token: await this.tokens.signSocketToken(user) };
  }
}
