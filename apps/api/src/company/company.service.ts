import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { Company } from '@prisma/client';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { requireCompany } from '../auth/require-company';
import { PrismaService } from '../database/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService) {}

  // Só quem ainda não tem empresa pode criar uma; o usuário fica vinculado a ela
  // (é preciso entrar de novo para o token trazer o novo companyId).
  async create(user: JwtPayload, dto: CreateCompanyDto): Promise<Company> {
    if (user.companyId) throw new ForbiddenException('Usuário já vinculado a uma empresa.');
    if (dto.documentNumber) {
      const existing = await this.prisma.company.findUnique({ where: { documentNumber: dto.documentNumber } });
      if (existing) throw new ConflictException('Documento empresarial já cadastrado.');
    }

    return this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({ data: dto });
      await tx.user.update({ where: { id: user.sub }, data: { companyId: company.id } });
      return company;
    });
  }

  async findMine(user: JwtPayload): Promise<Company> {
    const companyId = requireCompany(user);
    return this.prisma.company.findUniqueOrThrow({ where: { id: companyId } });
  }
}
