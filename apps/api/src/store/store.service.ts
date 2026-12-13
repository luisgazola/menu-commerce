import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { requireCompany } from '../auth/require-company';
import { PrismaService } from '../database/prisma.service';
import { CreateStoreDto } from './dto/create-store.dto';

@Injectable()
export class StoreService {
  constructor(private readonly prisma: PrismaService) {}

  // A loja é sempre criada na empresa do usuário logado; um companyId enviado no corpo é ignorado.
  async create(user: JwtPayload, dto: CreateStoreDto) {
    const companyId = requireCompany(user);
    const { companyId: _ignored, ...data } = dto;
    try { return await this.prisma.store.create({ data: { ...data, companyId } }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Endereço (slug) da loja já está em uso.'); throw error; }
  }

  list(user: JwtPayload) {
    const companyId = requireCompany(user);
    return this.prisma.store.findMany({ where: { companyId }, orderBy: { name: 'asc' } });
  }
}
