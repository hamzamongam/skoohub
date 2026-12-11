import "server-only";
import { z } from "zod";

/** Comma-separated list → trimmed, non-empty entries. */
const list = z
	.string()
	.optional()
	.transform((value) =>
		(value ?? "")
			.split(",")
			.map((entry) => entry.trim())
			.filter(Boolean),
	);

/** "true"/"false" env flag. */
const flag = z
	.enum(["true", "false"])
	.optional()
	.transform((value) => value === "true");

const EnvSchema = z.object({
	NODE_ENV: z
		.enum(["development", "test", "production"])
		.default("development"),
	DATABASE_URL: z.url("DATABASE_URL must be a postgres connection URL"),
	BETTER_AUTH_SECRET: z
		.string()
		.min(32, "BETTER_AUTH_SECRET needs at least 32 characters"),
	BETTER_AUTH_URL: z.url("BETTER_AUTH_URL must be the app's public URL"),
	/**
	 * Headers your proxy sets with the client IP, in order (default
	 * x-forwarded-for). Used for rate limiting; see server/utils/client-ip.ts.
	 */
	IP_ADDRESS_HEADERS: list,
	/** Proxy IPs/CIDRs that append to x-forwarded-for, e.g. "10.0.0.0/8". */
	TRUSTED_PROXIES: list,
	/** on | off. Default: on in production only. */
	RATE_LIMIT: z.enum(["on", "off"]).optional(),
	LOG_LEVEL: z
		.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
		.optional(),

	/** Show the "Coming soon" page instead of the app. */
	SHOW_COMING_SOON: flag,

	/**
	 * Resend API key. Without it, emails (with their links) are written to the
	 * log instead, which is only allowed outside production: in production,
	 * sending fails unless EMAIL_LOG_ONLY=true (e.g. a local Docker trial).
	 */
	RESEND_API_KEY: z.string().optional(),
	EMAIL_LOG_ONLY: flag,
	RESEND_FROM: z.string().default("SkooHub <onboarding@resend.dev>"),

	/** Cloudflare R2 (S3-compatible) storage for uploaded images. Optional. */
	R2_ACCOUNT_ID: z.string().optional(),
	R2_ACCESS_KEY_ID: z.string().optional(),
	R2_SECRET_ACCESS_KEY: z.string().optional(),
	R2_BUCKET_NAME: z.string().optional(),
	R2_PUBLIC_URL: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

function loadEnv(): Env {
	const parsed = EnvSchema.safeParse(process.env);
	if (parsed.success) return parsed.data;
	const problems = parsed.error.issues
		.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
		.join("\n");
	throw new Error(
		`Invalid environment variables (see .env.example):\n${problems}`,
	);
}

/**
 * Validated server environment. Import this instead of reading process.env.
 * It is checked once at startup (src/instrumentation.ts), so a bad env file
 * fails immediately with a clear list of problems.
 */
export const env = loadEnv();
