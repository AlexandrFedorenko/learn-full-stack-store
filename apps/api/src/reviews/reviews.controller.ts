import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Public } from '../common/decorators/auth.decorators';
import { ReviewDto } from '../common/zod';
import { ReviewsService } from './reviews.service';

@ApiTags('reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Public()
  @Get('products/:id/reviews')
  forProduct(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.forProduct(id);
  }

  @Public()
  @Get('products/:id/rating')
  rating(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.rating(id);
  }

  /** AI digest of all reviews (generated in background) */
  @Public()
  @Get('products/:id/review-summary')
  summary(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.summary(id);
  }

  @Get('products/:id/reviews/mine')
  mineForProduct(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.mineForProduct(user.id, id);
  }

  @Get('reviews/mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.reviews.mine(user.id);
  }

  @Post('reviews')
  create(@CurrentUser() user: AuthUser, @Body() dto: ReviewDto) {
    return this.reviews.create(user.id, dto);
  }

  @HttpCode(204)
  @Delete('reviews/:id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.remove(user.id, id);
  }
}
