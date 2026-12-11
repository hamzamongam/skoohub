// Prisma client for CLI scripts (src/db.ts is server-only, for the Next.js app).
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

for (const file of [".env.local", ".env"]) {
	try {
		process.loadEnvFile(file);
	} catch {
		// File not present: rely on the environment.
	}
}

export const prisma = new PrismaClient({
	adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
