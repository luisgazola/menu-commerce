import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { CatalogService } from './catalog.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateOptionGroupDto } from './dto/create-option-group.dto';
import { CreateOptionItemDto } from './dto/create-option-item.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateProductDto } from './dto/update-product.dto';

type AuthRequest = Request & { user: JwtPayload };

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly service: CatalogService) {}

  @Get(':storeSlug')
  menu(@Param('storeSlug') storeSlug: string, @Query('search') search?: string) { return this.service.publicMenu(storeSlug, search); }
}

@ApiTags('admin/catalog')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin')
export class AdminCatalogController {
  constructor(private readonly service: CatalogService) {}

  @Get('stores/:storeId/categories') listCategories(@Req() req: AuthRequest, @Param('storeId') storeId: string) { return this.service.listCategories(req.user, storeId); }
  @Post('categories') createCategory(@Req() req: AuthRequest, @Body() dto: CreateCategoryDto) { return this.service.createCategory(req.user, dto); }
  @Patch('categories/:id') updateCategory(@Req() req: AuthRequest, @Param('id') id: string, @Body() dto: UpdateCategoryDto) { return this.service.updateCategory(req.user, id, dto); }
  @Delete('categories/:id') deleteCategory(@Req() req: AuthRequest, @Param('id') id: string) { return this.service.deactivateCategory(req.user, id); }

  @Get('stores/:storeId/products') listProducts(@Req() req: AuthRequest, @Param('storeId') storeId: string) { return this.service.listProducts(req.user, storeId); }
  @Post('products') createProduct(@Req() req: AuthRequest, @Body() dto: CreateProductDto) { return this.service.createProduct(req.user, dto); }
  @Patch('products/:id') updateProduct(@Req() req: AuthRequest, @Param('id') id: string, @Body() dto: UpdateProductDto) { return this.service.updateProduct(req.user, id, dto); }
  @Delete('products/:id') deleteProduct(@Req() req: AuthRequest, @Param('id') id: string) { return this.service.deactivateProduct(req.user, id); }

  @Post('products/:productId/options') createGroup(@Req() req: AuthRequest, @Param('productId') productId: string, @Body() dto: CreateOptionGroupDto) { return this.service.createOptionGroup(req.user, productId, dto); }
  @Post('option-groups/:groupId/items') createItem(@Req() req: AuthRequest, @Param('groupId') groupId: string, @Body() dto: CreateOptionItemDto) { return this.service.createOptionItem(req.user, groupId, dto); }
}
