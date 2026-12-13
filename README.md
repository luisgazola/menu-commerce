<p align="right">
  <strong>Português</strong> · <a href="README.en-US.md">English</a>
</p>

<p align="center">
  <img src="https://skillicons.dev/icons?i=ts,nextjs,react,nestjs,prisma,postgres,redis,docker,pnpm" alt="TypeScript, Next.js, React, NestJS, Prisma, PostgreSQL, Redis, Docker e pnpm" />
</p>

<h1 align="center">MenuCommerce</h1>

<p align="center">
  Plataforma de cardápio online com catálogo, personalização de produtos, carrinho, checkout, pedidos, cupons, promoções e envio manual do pedido pelo WhatsApp. É um monorepo TypeScript com Next.js no frontend e NestJS na API, usando Prisma e PostgreSQL como fonte autoritativa: a API recalcula produtos, opções, descontos e total antes de criar cada pedido, e o painel administrativo é isolado por empresa via JWT.
</p>

<p align="center">
  <img alt="Versão" src="https://img.shields.io/github/package-json/v/luisgazola/menu-commerce?style=flat-square&label=vers%C3%A3o&color=2563eb">
  <a href="LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-16a34a?style=flat-square"></a>
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="NestJS 11" src="https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs&logoColor=white">
  <img alt="Prisma 6" src="https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white">
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white">
</p>

<p align="center">
  <a href="#-começando">Começando</a> ·
  <a href="#️-executando-os-testes">Testes</a> ·
  <a href="#-implantação">Implantação</a> ·
  <a href="#️-construído-com">Construído com</a> ·
  <a href="#️-colaborando">Colaborando</a> ·
  <a href="#-licença">Licença</a>
</p>

## 🚀 Começando

Essas instruções permitirão que você obtenha uma cópia do projeto em operação na sua máquina local para fins de desenvolvimento e teste.

Consulte **[Implantação](#-implantação)** para saber como implantar o projeto. O guia detalhado (regras de negócio, endpoints, variáveis do WhatsApp, migrations e backups) está em [`docs/GUIA.md`](docs/GUIA.md).

### 📋 Pré-requisitos

* [Node.js](https://nodejs.org/) 20 ou superior
* [pnpm](https://pnpm.io/) 10.13.1 ou compatível
* [Docker](https://docs.docker.com/get-docker/) e Docker Compose (PostgreSQL 16, Redis 7 e MongoDB)

```bash
node --version && pnpm --version && docker compose version
```

### 🔧 Instalação

Clone o repositório e copie o ambiente de exemplo:

```bash
git clone https://github.com/luisgazola/menu-commerce.git
cd menu-commerce
cp .env.example .env
```

Suba os bancos de dados:

```bash
pnpm db:up
```

Instale as dependências, gere o cliente Prisma e aplique as migrations versionadas:

```bash
pnpm install
pnpm api:prisma:generate
pnpm --filter @menu-commerce/api exec prisma migrate deploy
```

Carregue os dados de demonstração e inicie em modo de desenvolvimento:

```bash
pnpm api:seed
pnpm dev
```

Abra o cardápio em `http://localhost:3000` e o painel em `http://localhost:3000/admin` (login do seed: `admin@local.test` / `Admin@123456`, só para uso local). Para conferir a API:

```bash
curl http://localhost:3001/api/v1/health
curl http://localhost:3001/api/v1/catalog/demo
```

<details>
<summary><strong>Endereços locais</strong></summary>

| Recurso | Endereço |
| :--- | :--- |
| Cardápio | `http://localhost:3000` |
| Administração | `http://localhost:3000/admin` |
| Pedidos | `http://localhost:3000/admin/pedidos` |
| Promoções | `http://localhost:3000/admin/promocoes` |
| WhatsApp | `http://localhost:3000/admin/whatsapp` |
| API | `http://localhost:3001/api/v1` |
| Swagger | `http://localhost:3001/docs` |

</details>

## ⚙️ Executando os testes

Os testes são executados em todos os pacotes do monorepo:

```bash
pnpm test
```

> [!NOTE]
> A API já tem o Jest configurado, mas ainda não há arquivos de teste; o pacote web ganhará testes numa próxima versão. Até lá, a validação mínima antes de cada release é a compilação completa e o roteiro manual abaixo.

### 🔩 Analise os testes de ponta a ponta

Valide o schema e o estado das migrations e compile tudo, para garantir que banco, API e frontend continuam coerentes entre si:

```bash
pnpm --filter @menu-commerce/api exec prisma validate
pnpm --filter @menu-commerce/api exec prisma migrate status
pnpm build
```

Em seguida, percorra o fluxo completo no navegador: login administrativo, catálogo e personalização, criação de pedido, rastreamento com telefone correto e incorreto, transições de status, cupons válidos e inválidos, link do WhatsApp e expiração do token.

### ⌨️ E testes de estilo de codificação

ESLint na API e `next lint` no frontend, para manter o padrão de código TypeScript; `git diff --check` evita espaços e finais de linha incorretos.

```bash
pnpm lint
git diff --check
```

## 📦 Implantação

* Gere a build de produção com `pnpm build` e rode as migrations com `prisma migrate deploy` — **nunca** aceite reset do banco com dados que precisam ser preservados.
* Troque `JWT_SECRET` por uma chave longa e aleatória (`openssl rand -hex 32`) e não versione o `.env`. Com `NODE_ENV=production`, a API se recusa a subir com o valor de exemplo.
* Rode o seed em produção só com `ADMIN_PASSWORD` próprio (12+ caracteres).
* Atrás de proxy reverso, defina `TRUST_PROXY=1` para o limite de tentativas de login usar o IP real do cliente.
* O Swagger (`/docs`) fica desligado em produção; ligue com `SWAGGER_ENABLED=true` só se precisar.
* Backup: `scripts/backup-db.sh` gera um dump verificado em `backups/` e apaga os com mais de 14 dias (`BACKUP_RETENTION_DAYS`). Agende no cron (ex.: `0 3 * * *`) e rode antes de cada migration. Para restaurar: `scripts/backup-db.sh --restore ARQUIVO.dump`. Guarde uma cópia fora do servidor.
* O MongoDB 4.4 do ambiente local está fora de suporte: em produção, use uma versão suportada ou serviço gerenciado.

Passo a passo de atualização em [`docs/`](docs/) (`UPGRADE_*.md`, `RELEASE_CHECKLIST_*.md` e `HARDENING_*.md`).

## 🛠️ Construído com

* [Next.js 15](https://nextjs.org/) + [React 19](https://react.dev/) - Frontend do cardápio e do painel
* [NestJS 11](https://nestjs.com/) - API REST com Swagger/OpenAPI
* [Prisma 6](https://www.prisma.io/) - ORM e migrations
* [PostgreSQL 16](https://www.postgresql.org/) - Banco de dados principal
* [Passport](https://www.passportjs.org/) + JWT + [Argon2](https://github.com/ranisalt/node-argon2) - Autenticação
* [Redis 7](https://redis.io/) e [MongoDB](https://www.mongodb.com/) - Provisionados para evoluções futuras
* [pnpm workspaces](https://pnpm.io/workspaces) e [Docker Compose](https://docs.docker.com/compose/) - Monorepo e infraestrutura local

## 🖇️ Colaborando

Por favor, leia o [CONTRIBUTING.md](CONTRIBUTING.md) para obter detalhes sobre o nosso código de conduta e o processo para nos enviar pull requests. O projeto usa Conventional Commits, branches `feature/*`, `fix/*`, `hotfix/*` e `release/*`, e PRs de feature para `develop`.

## 📌 Versão

Nós usamos [SemVer](https://semver.org/lang/pt-BR/) para controle de versão. Para as versões disponíveis, observe as [tags neste repositório](https://github.com/luisgazola/menu-commerce/tags) e o [CHANGELOG](CHANGELOG.md) (formato Keep a Changelog).

## ✒️ Autores

* **Luís Fernando Gazola** - *Criação e manutenção* - [luisgazola](https://github.com/luisgazola)

Você também pode ver a lista de todos os [colaboradores](https://github.com/luisgazola/menu-commerce/graphs/contributors) que participaram deste projeto.

## 📄 Licença

Este projeto está sob a licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.

## 🎁 Expressões de gratidão

* Deixe uma ⭐ no repositório;
* Conte a outras pessoas sobre este projeto 📢;
* Indique para uma lanchonete que ainda anota pedido no papel 🍔;
* Um agradecimento publicamente 🫂.

---

<p align="center">
  ⌨️ com ❤️ por <a href="https://github.com/luisgazola">Luís Fernando Gazola</a> 😊
</p>
