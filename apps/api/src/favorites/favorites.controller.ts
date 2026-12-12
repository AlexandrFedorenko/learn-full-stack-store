import { Controller, Get, Injectable, Module, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/auth.decorators';
import { productSelect, toProductDto } from '../common/mappers';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { product: { select: productSelect } },
    });
    return favorites.map((f) => ({ id: f.id, product: toProductDto(f.product) }));
  }

  async ids(userId: string) {
    const rows = await this.prisma.favorite.findMany({ where: { userId }, select: { productId: true } });
    return rows.map((r) => r.productId);
  }

  async toggle(userId: string, productId: string) {
    const { count } = await this.prisma.favorite.deleteMany({ where: { userId, productId } });
    if (count > 0) return { favorited: false };
    await this.prisma.favorite.create({ data: { userId, productId } });
    return { favorited: true };
  }
}

@ApiTags('favorites')
@ApiCookieAuth()
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.favorites.list(user.id);
  }

  /** Product ids only – lets product grids render hearts with one request */
  @Get('ids')
  ids(@CurrentUser() user: AuthUser) {
    return this.favorites.ids(user.id);
  }

  @Post(':productId/toggle')
  toggle(@CurrentUser() user: AuthUser, @Param('productId', ParseUUIDPipe) productId: string) {
    return this.favorites.toggle(user.id, productId);
  }
}

@Module({ controllers: [FavoritesController], providers: [FavoritesService] })
export class FavoritesModule {}
