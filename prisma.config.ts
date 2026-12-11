import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// The Prisma CLI runs under Node, which does not read env files on its own.
// Next.js reads .env.local, so load the same file here when it exists;
// in CI/production, set DATABASE_URL in the environment.
for (const file of [".env.local", ".env"]) {
	if (existsSync(file)) process.loadEnvFile(file);
}

export default defineConfig({
	schema: "prisma/schema.prisma",
	migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
	// Left undefined, `prisma generate` still works; db/migrate commands need it.
	datasource: { url: process.env.DATABASE_URL },
});
