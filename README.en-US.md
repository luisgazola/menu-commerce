<p align="right">
  <a href="README.md">Português</a> · <strong>English</strong>
</p>

<p align="center">
  <img src="https://skillicons.dev/icons?i=ts,nextjs,react,nestjs,prisma,postgres,redis,docker,pnpm" alt="TypeScript, Next.js, React, NestJS, Prisma, PostgreSQL, Redis, Docker and pnpm" />
</p>

<h1 align="center">MenuCommerce</h1>

<p align="center">
  Online menu platform with catalog, product customization, cart, checkout, orders, coupons, promotions and manual order sharing via WhatsApp. It is a TypeScript monorepo with Next.js on the frontend and NestJS for the API, using Prisma and PostgreSQL as the source of truth: the API recalculates products, options, discounts and totals before creating each order, and the admin panel is isolated per company through JWT.
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/github/package-json/v/luisgazola/menu-commerce?style=flat-square&label=version&color=2563eb">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-16a34a?style=flat-square"></a>
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="NestJS 11" src="https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs&logoColor=white">
  <img alt="Prisma 6" src="https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white">
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white">
</p>

<p align="center">
  <a href="#-getting-started">Getting started</a> ·
  <a href="#️-running-the-tests">Tests</a> ·
  <a href="#-deployment">Deployment</a> ·
  <a href="#️-built-with">Built with</a> ·
  <a href="#️-contributing">Contributing</a> ·
  <a href="#-license">License</a>
</p>

## 🚀 Getting started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes.

See **[Deployment](#-deployment)** for notes on how to deploy the project. The detailed guide (business rules, endpoints, WhatsApp template variables, migrations and backups) is in [`docs/GUIA.md`](docs/GUIA.md) (Portuguese).

### 📋 Prerequisites

* [Node.js](https://nodejs.org/) 20 or later
* [pnpm](https://pnpm.io/) 10.13.1 or compatible
* [Docker](https://docs.docker.com/get-docker/) and Docker Compose (PostgreSQL 16, Redis 7 and MongoDB)

```bash
node --version && pnpm --version && docker compose version
```

### 🔧 Installing

Clone the repository and copy the sample environment:

```bash
git clone https://github.com/luisgazola/menu-commerce.git
cd menu-commerce
cp .env.example .env
```

Start the databases:

```bash
pnpm db:up
```

Install dependencies, generate the Prisma client and apply the versioned migrations:

```bash
pnpm install
pnpm api:prisma:generate
pnpm --filter @menu-commerce/api exec prisma migrate deploy
```

Load the demo data and start in development mode:

```bash
pnpm api:seed
pnpm dev
```

Open the menu at `http://localhost:3000` and the admin panel at `http://localhost:3000/admin` (seed login: `admin@local.test` / `Admin@123456`, local use only). To check the API:

```bash
curl http://localhost:3001/api/v1/health
curl http://localhost:3001/api/v1/catalog/demo
```

<details>
<summary><strong>Local addresses</strong></summary>

| Resource | Address |
| :--- | :--- |
| Menu | `http://localhost:3000` |
| Admin | `http://localhost:3000/admin` |
| Orders | `http://localhost:3000/admin/pedidos` |
| Promotions | `http://localhost:3000/admin/promocoes` |
| WhatsApp | `http://localhost:3000/admin/whatsapp` |
| API | `http://localhost:3001/api/v1` |
| Swagger | `http://localhost:3001/docs` |

</details>

## ⚙️ Running the tests

Tests run across every package in the monorepo:

```bash
pnpm test
```

> [!NOTE]
> The API already has Jest configured but no test files yet; the web package will get tests in an upcoming version. Until then, the minimum validation before each release is the full build plus the manual checklist below.

### 🔩 Break down into end to end tests

Validate the schema and migration status and build everything, to make sure database, API and frontend stay consistent with each other:

```bash
pnpm --filter @menu-commerce/api exec prisma validate
pnpm --filter @menu-commerce/api exec prisma migrate status
pnpm build
```

Then walk through the full flow in the browser: admin login, catalog and customization, order creation, tracking with the right and wrong phone, status transitions, valid and invalid coupons, the WhatsApp link and token expiry.

### ⌨️ And coding style tests

ESLint on the API and `next lint` on the frontend keep the TypeScript code consistent; `git diff --check` catches stray whitespace and line endings.

```bash
pnpm lint
git diff --check
```

## 📦 Deployment

* Build for production with `pnpm build` and run migrations with `prisma migrate deploy` — **never** accept a database reset when data must be preserved.
* Replace `JWT_SECRET` with a long random key (`openssl rand -hex 32`) and never commit `.env`. With `NODE_ENV=production`, the API refuses to start with the example value.
* Only run the seed in production with your own `ADMIN_PASSWORD` (12+ characters).
* Behind a reverse proxy, set `TRUST_PROXY=1` so the login attempt limit sees the real client IP.
* Swagger (`/docs`) is off in production; enable it with `SWAGGER_ENABLED=true` only if needed.
* Backup: `scripts/backup-db.sh` writes a verified dump to `backups/` and deletes ones older than 14 days (`BACKUP_RETENTION_DAYS`). Schedule it with cron (e.g. `0 3 * * *`) and run it before each migration. To restore: `scripts/backup-db.sh --restore FILE.dump`. Keep a copy off the server.
* The MongoDB 4.4 used locally is out of support: in production, use a supported version or a managed service.

Step-by-step upgrade notes in [`docs/`](docs/) (`UPGRADE_*.md`, `RELEASE_CHECKLIST_*.md` and `HARDENING_*.md`).

## 🛠️ Built with

* [Next.js 15](https://nextjs.org/) + [React 19](https://react.dev/) - Menu and admin frontend
* [NestJS 11](https://nestjs.com/) - REST API with Swagger/OpenAPI
* [Prisma 6](https://www.prisma.io/) - ORM and migrations
* [PostgreSQL 16](https://www.postgresql.org/) - Main database
* [Passport](https://www.passportjs.org/) + JWT + [Argon2](https://github.com/ranisalt/node-argon2) - Authentication
* [Redis 7](https://redis.io/) and [MongoDB](https://www.mongodb.com/) - Provisioned for future work
* [pnpm workspaces](https://pnpm.io/workspaces) and [Docker Compose](https://docs.docker.com/compose/) - Monorepo and local infrastructure

## 🖇️ Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests. The project uses Conventional Commits, `feature/*`, `fix/*`, `hotfix/*` and `release/*` branches, and feature PRs into `develop`.

## 📌 Versioning

We use [SemVer](https://semver.org/) for versioning. For the versions available, see the [tags on this repository](https://github.com/luisgazola/menu-commerce/tags) and the [CHANGELOG](CHANGELOG.md) (Keep a Changelog format).

## ✒️ Authors

* **Luís Fernando Gazola** - *Creator and maintainer* - [luisgazola](https://github.com/luisgazola)

See also the list of [contributors](https://github.com/luisgazola/menu-commerce/graphs/contributors) who participated in this project.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🎁 Acknowledgements

* Leave a ⭐ on the repository;
* Tell other people about this project 📢;
* Recommend it to a snack bar still taking orders on paper 🍔;
* Say thanks publicly 🫂.

---

<p align="center">
  ⌨️ with ❤️ by <a href="https://github.com/luisgazola">Luís Fernando Gazola</a> 😊
</p>
