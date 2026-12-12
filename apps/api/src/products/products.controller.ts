import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Public, Roles } from '../common/decorators/auth.decorators';
import { ProductDto, ProductQueryDto, ProductUpdateDto } from '../common/zod';
import { ProductsService } from './products.service';
import { AiService } from '../ai/ai.service';

const upload = FileInterceptor('image', { limits: { fileSize: 2 * 1024 * 1024 } });

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly ai: AiService,
  ) {}

  @Public()
  @Get()
  list(@Query() query: ProductQueryDto) {
    return this.products.list(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.products.findOne(id);
  }

  /** Vector-similarity recommendations ("you may also like") */
  @Public()
  @Get(':id/similar')
  similar(@Param('id', ParseUUIDPipe) id: string) {
    return this.ai.similarProducts(id, 4);
  }

  @Roles('ADMIN')
  @ApiConsumes('multipart/form-data')
  @Post()
  @UseInterceptors(upload)
  create(@Body() dto: ProductDto, @UploadedFile() image: Express.Multer.File, @CurrentUser() user: AuthUser) {
    return this.products.create(dto, image, user.id);
  }

  @Roles('ADMIN')
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ProductUpdateDto) {
    return this.products.update(id, dto);
  }

  @Roles('ADMIN')
  @ApiConsumes('multipart/form-data')
  @Patch(':id/image')
  @UseInterceptors(upload)
  updateImage(@Param('id', ParseUUIDPipe) id: string, @UploadedFile() image: Express.Multer.File) {
    return this.products.updateImage(id, image);
  }

  @Roles('ADMIN')
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.products.remove(id);
  }
}
