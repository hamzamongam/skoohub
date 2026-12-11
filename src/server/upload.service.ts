import "server-only";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { BadRequestError } from "@/server/errors";
import { logger } from "@/server/logger";
import { R2_BUCKET_NAME, R2_PUBLIC_URL, r2 } from "@/server/r2";

/** Largest accepted image. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

type ImageType = { contentType: string; extension: string };

/**
 * Detects the image format from the file's first bytes. The client's
 * `file.type` and file name are not trusted: files are served from a public
 * bucket, so an HTML file labelled "image/png" must not get through.
 */
export function detectImageType(bytes: Uint8Array): ImageType | null {
	const ascii = (start: number, end: number) =>
		String.fromCharCode(...bytes.subarray(start, end));
	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
		return { contentType: "image/jpeg", extension: "jpg" };
	if (ascii(0, 8) === "\x89PNG\r\n\x1a\n")
		return { contentType: "image/png", extension: "png" };
	if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a")
		return { contentType: "image/gif", extension: "gif" };
	if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP")
		return { contentType: "image/webp", extension: "webp" };
	return null;
}

/** Image storage on Cloudflare R2. Features receive it through their module. */
export class UploadService {
	/**
	 * Uploads a JPEG, PNG, GIF or WebP image (max 5MB) under `folder/` and
	 * returns its public URL and storage key.
	 * @throws {BadRequestError} for other file types or larger files.
	 */
	async createUploadUrl({
		file,
		folder,
	}: {
		file: File;
		folder: "students" | "teachers";
	}) {
		// Check the size before reading the file into memory.
		if (file.size > MAX_IMAGE_BYTES) {
			throw new BadRequestError("Image must be 5MB or smaller.");
		}
		const bytes = new Uint8Array(await file.arrayBuffer());
		const type = detectImageType(bytes);
		if (!type) {
			throw new BadRequestError(
				"Only JPEG, PNG, GIF or WebP images are allowed.",
			);
		}

		// The extension comes from the detected type, never the client's file name.
		const key = `${folder}/${Date.now()}-${crypto.randomUUID()}.${type.extension}`;

		try {
			await r2.send(
				new PutObjectCommand({
					Bucket: R2_BUCKET_NAME,
					Key: key,
					Body: bytes,
					ContentType: type.contentType,
				}),
			);
			return { url: `${R2_PUBLIC_URL}/${key}`, key };
		} catch (err) {
			logger.error({ err, key }, "R2 upload failed");
			throw new Error("Failed to upload image to storage.");
		}
	}

	async deleteImage(key: string) {
		try {
			await r2.send(
				new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }),
			);
		} catch (err) {
			logger.error({ err, key }, "R2 delete failed");
			throw new Error("Failed to delete image from storage.");
		}
	}
}
