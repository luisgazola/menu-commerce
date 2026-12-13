import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { CreateStoreDto } from './dto/create-store.dto';
import { StoreService } from './store.service';

type AuthRequest = Request & { user: JwtPayload };

@ApiTags('admin/stores') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Controller('admin/stores')
export class StoreController {
  constructor(private readonly service: StoreService) {}
  @Get() list(@Req() req: AuthRequest) { return this.service.list(req.user); }
  @Post() create(@Req() req: AuthRequest, @Body() dto: CreateStoreDto) { return this.service.create(req.user, dto); }
}
