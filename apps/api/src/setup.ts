import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

// Atrás de proxy reverso (Nginx, Caddy, Cloudflare), defina TRUST_PROXY (ex.: 1) para o
// limite de tentativas enxergar o IP real do cliente em vez do IP do proxy.
function trustProxySetting(value: string | undefined): boolean | number | string {
  if (!value) return false;
  if (value === 'true') return true;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}

// Configuração compartilhada entre o servidor (main.ts) e os testes ponta a ponta.
export function configureApp(app: NestExpressApplication): void {
  app.set('trust proxy', trustProxySetting(process.env.TRUST_PROXY));
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  // Documentação da API só fora de produção, salvo se SWAGGER_ENABLED=true.
  const swaggerEnabled = process.env.SWAGGER_ENABLED === 'true' || process.env.NODE_ENV !== 'production';
  // Cabeçalhos de segurança. A CSP é desligada só quando o Swagger está ativo, pois a tela dele usa scripts inline.
  app.use(helmet({ contentSecurityPolicy: swaggerEnabled ? false : undefined }));
  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('MenuCommerce API')
      .setDescription('API da plataforma MenuCommerce')
      .setVersion('0.7.1')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerConfig));
  }
}
