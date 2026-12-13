import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Company } from '@prisma/client';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { CompanyService } from './company.service';
import { CreateCompanyDto } from './dto/create-company.dto';

@ApiTags('company')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post()
  create(@Req() req: Request & { user: JwtPayload }, @Body() dto: CreateCompanyDto): Promise<Company> {
    return this.companyService.create(req.user, dto);
  }

  @Get()
  findMine(@Req() req: Request & { user: JwtPayload }): Promise<Company> {
    return this.companyService.findMine(req.user);
  }
}
