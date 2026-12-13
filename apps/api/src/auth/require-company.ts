import { ForbiddenException } from '@nestjs/common';
import { JwtPayload } from './jwt-payload.interface';

export function requireCompany(user: JwtPayload): string {
  if (!user.companyId) {
    throw new ForbiddenException('Usuário sem empresa vinculada.');
  }
  return user.companyId;
}
