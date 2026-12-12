import { Body, Controller, Module, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { AuthUser, CurrentUser } from '../common/decorators/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { toUserDto } from '../auth/auth.service';

class UpdateProfileDto extends createZodDto(z.object({ name: z.string().trim().min(2).max(60) })) {}

@ApiTags('users')
@ApiCookieAuth()
@Controller('users/me')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Patch()
  async update(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return toUserDto(await this.prisma.user.update({ where: { id: user.id }, data: { name: dto.name } }));
  }

  @ApiConsumes('multipart/form-data')
  @Post('avatar')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 2 * 1024 * 1024 } }))
  async avatar(@CurrentUser() user: AuthUser, @UploadedFile() image: Express.Multer.File) {
    const old = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const avatarUrl = await this.storage.saveImage(image);
    const updated = await this.prisma.user.update({ where: { id: user.id }, data: { avatarUrl } });
    if (old.avatarUrl) await this.storage.remove(old.avatarUrl);
    return toUserDto(updated);
  }
}

@Module({ controllers: [UsersController] })
export class UsersModule {}
