import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, RecordStatus } from '@prisma/client';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { requireCompany } from '../auth/require-company';
import { PrismaService } from '../database/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateOptionGroupDto } from './dto/create-option-group.dto';
import { CreateOptionItemDto } from './dto/create-option-item.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const slugify = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async publicMenu(storeSlug: string, search?: string) {
    const store = await this.prisma.store.findFirst({ where: { slug: storeSlug, status: RecordStatus.ACTIVE } });
    if (!store) throw new NotFoundException('Loja não encontrada.');
    const categories = await this.prisma.category.findMany({
      where: { storeId: store.id, status: RecordStatus.ACTIVE },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      include: {
        products: {
          where: {
            status: RecordStatus.ACTIVE,
            ...(search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { description: { contains: search, mode: 'insensitive' } }] } : {})
          },
          orderBy: [{ featured: 'desc' }, { name: 'asc' }],
          include: { optionGroups: { orderBy: { displayOrder: 'asc' }, include: { items: { where: { status: RecordStatus.ACTIVE }, orderBy: { displayOrder: 'asc' } } } } }
        }
      }
    });
    return { store, categories: categories.filter((category) => category.products.length > 0 || !search) };
  }

  listCategories(user: JwtPayload, storeId: string) {
    return this.withStore(user, storeId, () =>
      this.prisma.category.findMany({ where: { storeId }, orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }] })
    );
  }

  async createCategory(user: JwtPayload, dto: CreateCategoryDto) {
    await this.requireStore(user, dto.storeId);
    const slug = slugify(dto.name);
    try { return await this.prisma.category.create({ data: { ...dto, slug } }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Categoria já cadastrada.'); throw error; }
  }

  async updateCategory(user: JwtPayload, id: string, dto: UpdateCategoryDto) {
    await this.requireCategory(user, id);
    if (dto.storeId) await this.requireStore(user, dto.storeId);
    return this.prisma.category.update({ where: { id }, data: { ...dto, ...(dto.name ? { slug: slugify(dto.name) } : {}) } });
  }

  async deactivateCategory(user: JwtPayload, id: string) {
    await this.requireCategory(user, id);
    return this.prisma.category.update({ where: { id }, data: { status: RecordStatus.INACTIVE } });
  }

  listProducts(user: JwtPayload, storeId: string) {
    return this.withStore(user, storeId, () =>
      this.prisma.product.findMany({ where: { storeId }, orderBy: { name: 'asc' }, include: { category: true, optionGroups: { include: { items: true } } } })
    );
  }

  async createProduct(user: JwtPayload, dto: CreateProductDto) {
    await this.requireStore(user, dto.storeId);
    const category = await this.prisma.category.findFirst({ where: { id: dto.categoryId, storeId: dto.storeId } });
    if (!category) throw new NotFoundException('Categoria inválida para esta loja.');
    const { price, promotionalPrice, ...rest } = dto;
    return this.prisma.product.create({ data: { ...rest, slug: slugify(dto.name), price: new Prisma.Decimal(price), promotionalPrice: promotionalPrice == null ? undefined : new Prisma.Decimal(promotionalPrice) } });
  }

  async updateProduct(user: JwtPayload, id: string, dto: UpdateProductDto) {
    const product = await this.requireProduct(user, id);
    const targetStoreId = dto.storeId ?? product.storeId;
    if (dto.storeId) await this.requireStore(user, dto.storeId);
    if (dto.storeId || dto.categoryId) {
      const category = await this.prisma.category.findFirst({ where: { id: dto.categoryId ?? product.categoryId, storeId: targetStoreId } });
      if (!category) throw new NotFoundException('Categoria inválida para esta loja.');
    }
    const { price, promotionalPrice, ...rest } = dto;
    return this.prisma.product.update({ where: { id }, data: { ...rest, ...(dto.name ? { slug: slugify(dto.name) } : {}), ...(price == null ? {} : { price: new Prisma.Decimal(price) }), ...(promotionalPrice === undefined ? {} : { promotionalPrice: promotionalPrice === null ? null : new Prisma.Decimal(promotionalPrice) }) } });
  }

  async deactivateProduct(user: JwtPayload, id: string) {
    await this.requireProduct(user, id);
    return this.prisma.product.update({ where: { id }, data: { status: RecordStatus.INACTIVE } });
  }

  async createOptionGroup(user: JwtPayload, productId: string, dto: CreateOptionGroupDto) {
    await this.requireProduct(user, productId);
    return this.prisma.productOptionGroup.create({ data: { productId, ...dto } });
  }

  async createOptionItem(user: JwtPayload, groupId: string, dto: CreateOptionItemDto) {
    const companyId = requireCompany(user);
    const group = await this.prisma.productOptionGroup.findFirst({ where: { id: groupId, product: { store: { companyId } } } });
    if (!group) throw new NotFoundException('Grupo de adicionais não encontrado.');
    return this.prisma.productOptionItem.create({ data: { groupId, name: dto.name, displayOrder: dto.displayOrder, additionalPrice: new Prisma.Decimal(dto.additionalPrice ?? 0) } });
  }

  // Toda operação administrativa confere se o recurso pertence à empresa do usuário logado.
  // Recursos de outra empresa respondem 404 para não revelar que existem.
  private async withStore<T>(user: JwtPayload, storeId: string, run: () => Promise<T>): Promise<T> {
    await this.requireStore(user, storeId);
    return run();
  }

  private async requireStore(user: JwtPayload, storeId: string) {
    const companyId = requireCompany(user);
    const store = await this.prisma.store.findFirst({ where: { id: storeId, companyId } });
    if (!store) throw new NotFoundException('Loja não encontrada.');
    return store;
  }

  private async requireCategory(user: JwtPayload, id: string) {
    const companyId = requireCompany(user);
    const category = await this.prisma.category.findFirst({ where: { id, store: { companyId } } });
    if (!category) throw new NotFoundException('Categoria não encontrada.');
    return category;
  }

  private async requireProduct(user: JwtPayload, id: string) {
    const companyId = requireCompany(user);
    const product = await this.prisma.product.findFirst({ where: { id, store: { companyId } } });
    if (!product) throw new NotFoundException('Produto não encontrado.');
    return product;
  }
}
