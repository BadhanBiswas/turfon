# Turfon

Turfon is a Next.js application foundation using TypeScript, the App Router, Tailwind CSS, and PostgreSQL through Prisma. The starter establishes feature-oriented code organization, relational user/team models, and a small role authorization layer without committing to an authentication provider or application-specific workflows.

## Requirements

- Node.js 20.9 or newer
- npm
- PostgreSQL

## Setup

1. Copy the sample environment file and set `DATABASE_URL` to a PostgreSQL database you can access:

   ```bash
   cp .env.example .env
   ```

2. Install dependencies, generate Prisma Client, apply the development database migration, and start Next.js:

   ```bash
   npm install
   npm run db:generate
   npm run db:migrate
   npm run dev
   ```

Open <http://localhost:3000> after the development server starts. Prisma needs a reachable PostgreSQL database for migration commands.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server. |
| `npm run build` | Create the production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint with the Next.js configuration. |
| `npm run typecheck` | Check TypeScript without emitting files. |
| `npm run db:generate` | Generate Prisma Client from the schema. |
| `npm run db:migrate` | Create or apply development migrations. |
| `npm run db:studio` | Open Prisma Studio. |

## Structure

- `src/app/` contains the App Router entry point, root layout, and global styles.
- `src/features/auth/` contains the four platform role identifiers and reusable authorization predicates. Authentication/session establishment is intentionally left to the provider selected for the product.
- `src/lib/prisma.ts` owns the shared Prisma Client instance.
- `prisma/schema.prisma` defines users, platform roles and assignments, teams, and team membership.

Platform roles are stored through the many-to-many `User`–`Role` relationship with `UserRole` as the join model, so a user may hold multiple platform roles. Team membership has its own `TeamRole` (`CAPTAIN` or `MEMBER`) and is not a platform role. Authorization helpers inspect a user's assigned platform role keys; they do not establish identity or grant a session.
