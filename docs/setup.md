# Local development

Prerequisites: Node.js 22.12+ and npm; PostgreSQL 16 (or Docker Compose for a local database).

1. Copy `.env.example` to `.env` and adjust the database URL if necessary.
2. Run `docker compose up -d db` or start your own local PostgreSQL instance.
3. Run `npm install` to install dependencies and generate Prisma Client.
4. Run `npm run db:validate` and `npm run db:migrate -- --name initial` to create the local schema.
5. Run `npm run dev` and open http://localhost:3000.
6. Run `npm run typecheck`, `npm run lint`, and `npm run build` for checks.

The Compose password is for loopback-only local development, never production. No hosted services are required. The source now implements credentials authentication and owner-scoped application APIs. After migrating, open `/sign-in` to create a local account. Use the exact `APP_ORIGIN` in your browser. No public registration should be enabled until verification and operational controls are ready. Dependency ranges are provisional until a real install generates a lockfile; the schema and build must be validated before claiming runtime readiness.
