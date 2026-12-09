import { beforeEach, describe, expect, it, vi } from "vitest";

describe("schoolRouter", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
	});

	it("should call schoolService.create in the create handler", async () => {
		const mockCreate = vi.fn();
		vi.doMock("../services/school.service", () => ({
			SchoolService: vi.fn().mockImplementation(function () {
				return {
					create: mockCreate,
				};
			}),
		}));

		const { schoolRouter } = await import("./school.router");

		const input = { name: "Test School", slug: "test-school" };
		const mockSchool = { id: "1", ...input };
		mockCreate.mockResolvedValue({
			success: true,
			data: mockSchool,
		} as any);

		const result = await schoolRouter.create["~orpc"].handler({
			input,
			context: {},
		} as any);

		expect(mockCreate).toHaveBeenCalledWith(input);
		expect(result).toEqual({
			success: true,
			data: mockSchool,
		});
	});

	it("should call schoolService.getById in the get handler", async () => {
		const mockGetById = vi.fn();
		vi.doMock("../services/school.service", () => ({
			SchoolService: vi.fn().mockImplementation(function () {
				return {
					getById: mockGetById,
				};
			}),
		}));

		const { schoolRouter } = await import("./school.router");

		const id = "1";
		const mockSchool = { id, name: "Test School", slug: "test-school" };
		mockGetById.mockResolvedValue({
			success: true,
			data: mockSchool,
		} as any);

		const result = await schoolRouter.get["~orpc"].handler({
			input: { id },
			context: { schoolId: id },
		} as any);

		expect(mockGetById).toHaveBeenCalledWith(id);
		expect(result).toEqual({
			success: true,
			data: mockSchool,
		});
	});

	it("does not return a school other than the caller's own", async () => {
		const mockGetById = vi.fn();
		vi.doMock("../services/school.service", () => ({
			SchoolService: vi.fn().mockImplementation(function () {
				return { getById: mockGetById };
			}),
		}));

		const { schoolRouter } = await import("./school.router");

		await expect(
			schoolRouter.get["~orpc"].handler({
				input: { id: "other-school" },
				context: { schoolId: "my-school" },
			} as any),
		).rejects.toThrow("not found");
		expect(mockGetById).not.toHaveBeenCalled();
	});
});
