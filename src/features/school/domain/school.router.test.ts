import { beforeEach, describe, expect, it, vi } from "vitest";

describe("schoolRouter", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
	});

	it("creates a school with its admin and reports the invitation", async () => {
		const mockCreate = vi.fn();
		vi.doMock("./school.service", () => ({
			SchoolService: vi.fn().mockImplementation(function () {
				return { createWithAdmin: mockCreate };
			}),
		}));

		const { schoolRouter } = await import("./school.router");

		const input = {
			name: "Test School",
			address: "",
			website: "",
			adminName: "Ravi",
			adminEmail: "ravi@example.com",
		};
		const created = {
			school: { id: "1", name: "Test School", slug: "test-school" },
			adminId: "u1",
			invited: true,
		};
		mockCreate.mockResolvedValue(created);
		const user = { id: "sa", role: "superAdmin" };
		const headers = new Headers();

		const result = await schoolRouter.create["~orpc"].handler({
			input,
			context: { user, headers },
		} as any);

		expect(mockCreate).toHaveBeenCalledWith(input, user, headers);
		expect(result).toMatchObject({ success: true, data: created });
		expect(result.message).toMatch(/invitation email was sent/);
	});

	it("should call schoolService.getById in the get handler", async () => {
		const mockGetById = vi.fn();
		vi.doMock("./school.service", () => ({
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
		vi.doMock("./school.service", () => ({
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
