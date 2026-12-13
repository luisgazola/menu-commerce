import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const expiresIn = Number(config.get<string>('JWT_EXPIRES_IN_SECONDS', '86400'));
        if (!Number.isInteger(expiresIn) || expiresIn <= 0) {
          throw new Error('JWT_EXPIRES_IN_SECONDS deve ser um número inteiro positivo.');
        }
        const secret = config.getOrThrow<string>('JWT_SECRET');
        // Em produção, recusa subir com o segredo de exemplo ou curto demais (fácil de adivinhar/forjar tokens).
        if (config.get<string>('NODE_ENV') === 'production' && (secret.length < 32 || secret.startsWith('troque-'))) {
          throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres aleatórios em produção (gere com: openssl rand -hex 32).');
        }
        return {
          secret,
          signOptions: { expiresIn }
        };
      }
    })
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [JwtModule]
})
export class AuthModule {}
