import "server-only";
import { S3Client } from "@aws-sdk/client-s3";
import { env } from "@/config/env";
import { logger } from "@/server/logger";

/** True when every R2 setting is present. Uploads fail clearly otherwise. */
export const r2Configured = Boolean(
	env.R2_ACCOUNT_ID &&
		env.R2_ACCESS_KEY_ID &&
		env.R2_SECRET_ACCESS_KEY &&
		env.R2_BUCKET_NAME &&
		env.R2_PUBLIC_URL,
);

if (!r2Configured) {
	logger.warn("R2 storage is not configured; image uploads will fail.");
}

/** Cloudflare R2 client (S3-compatible API). */
export const r2 = new S3Client({
	region: "auto",
	endpoint: `https://${env.R2_ACCOUNT_ID ?? "unconfigured"}.r2.cloudflarestorage.com`,
	credentials: {
		accessKeyId: env.R2_ACCESS_KEY_ID ?? "",
		secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? "",
	},
});

export const R2_BUCKET_NAME = env.R2_BUCKET_NAME ?? "";
export const R2_PUBLIC_URL = env.R2_PUBLIC_URL ?? "";
