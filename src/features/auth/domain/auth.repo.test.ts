import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { AuthRepository } from "./auth.repo";

/** Fake Prisma client: each method is a spy. */
const prisma = {
	user: { update: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
};

describe("AuthRepository", () => {
	const repo = new AuthRepository(prisma as unknown as PrismaClient);

	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("linkUserToSchool", () => {
		it("should link user to school", async () => {
			const userId = "user-1";
			const schoolId = "school-1";
			const role = "schoolAdmin";

			const mockUser = {
				id: userId,
				schoolId,
				role,
				email: "test@example.com",
			};
			vi.mocked(prisma.user.update).mockResolvedValue(mockUser as any);

			const result = await repo.linkUserToSchool(userId, schoolId, role);

			expect(prisma.user.update).toHaveBeenCalledWith({
				where: { id: userId },
				data: { schoolId, role },
			});
			expect(result).toEqual(mockUser);
		});

		it("should handle database errors when linking user to school", async () => {
			const userId = "user-1";
			const schoolId = "school-1";
			const role = "schoolAdmin";

			const dbError = new Error("Database connection failed");
			vi.mocked(prisma.user.update).mockRejectedValue(dbError);

			await expect(
				repo.linkUserToSchool(userId, schoolId, role),
			).rejects.toThrow("Database connection failed");

			expect(prisma.user.update).toHaveBeenCalledWith({
				where: { id: userId },
				data: { schoolId, role },
			});
		});

		it("should handle Prisma not found errors", async () => {
			const userId = "non-existent-user";
			const schoolId = "school-1";
			const role = "schoolAdmin";

			const prismaError = new Error("Record not found");
			prismaError.name = "NotFoundError";
			vi.mocked(prisma.user.update).mockRejectedValue(prismaError);

			await expect(
				repo.linkUserToSchool(userId, schoolId, role),
			).rejects.toThrow("Record not found");
		});
	});
});
