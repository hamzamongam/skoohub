import { beforeEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/server/r2", () => ({
	r2: { send },
	R2_BUCKET_NAME: "bucket",
	R2_PUBLIC_URL: "https://cdn.example",
}));

import { BadRequestError } from "@/server/errors";
import {
	detectImageType,
	MAX_IMAGE_BYTES,
	UploadService,
} from "./upload.service";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0];
const file = (bytes: number[] | Uint8Array, name: string, type: string) =>
	new File([new Uint8Array(bytes)], name, { type });

describe("UploadService", () => {
	const service = new UploadService();

	beforeEach(() => send.mockReset().mockResolvedValue({}));

	it("uploads a real image with the detected type and extension", async () => {
		// Name and type claim something else: the bytes decide.
		const result = await service.createUploadUrl({
			file: file(PNG, "photo.html", "text/html"),
			folder: "students",
		});

		const command = send.mock.calls[0][0].input;
		expect(command.ContentType).toBe("image/png");
		expect(command.Key).toMatch(/^students\/\d+-[\w-]+\.png$/);
		expect(result.url).toBe(`https://cdn.example/${command.Key}`);
	});

	it("rejects a non-image file even if it claims to be an image", async () => {
		await expect(
			service.createUploadUrl({
				file: file(
					[...new TextEncoder().encode("<script>alert(1)</script>")],
					"x.png",
					"image/png",
				),
				folder: "students",
			}),
		).rejects.toThrow(BadRequestError);
		expect(send).not.toHaveBeenCalled();
	});

	it("rejects files over 5MB before reading them", async () => {
		const big = file(
			new Uint8Array(MAX_IMAGE_BYTES + 1),
			"big.png",
			"image/png",
		);
		const read = vi.spyOn(big, "arrayBuffer");

		await expect(
			service.createUploadUrl({ file: big, folder: "students" }),
		).rejects.toThrow("5MB");
		expect(read).not.toHaveBeenCalled();
		expect(send).not.toHaveBeenCalled();
	});

	it("detects JPEG, GIF and WebP", () => {
		expect(
			detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.extension,
		).toBe("jpg");
		expect(
			detectImageType(new TextEncoder().encode("GIF89a..."))?.extension,
		).toBe("gif");
		expect(
			detectImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))
				?.extension,
		).toBe("webp");
		expect(detectImageType(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
	});
});
