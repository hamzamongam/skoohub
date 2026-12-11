import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src", import.meta.url)),
			// "server-only" throws outside React Server Components; tests import server code.
			"server-only": fileURLToPath(
				new URL("./test/server-only.ts", import.meta.url),
			),
		},
	},
	test: {
		// Service/router tests use fakes (node); UI tests opt into jsdom per file.
		include: ["src/**/*.test.{ts,tsx}"],
		environment: "node",
		globals: true,
		setupFiles: ["./src/test/setup.ts"],
		// Dummy values so modules that load src/config/env.ts can be imported.
		env: {
			DATABASE_URL: "postgresql://test:test@localhost:5432/test",
			BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
			BETTER_AUTH_URL: "http://localhost:3000",
			LOG_LEVEL: "silent",
		},
	},
});
