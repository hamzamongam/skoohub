import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError } from "@/server/errors";
import { SchoolService, slugify } from "./school.service";

describe("SchoolService", () => {
	let service: SchoolService;
	let repo: any;

	beforeEach(() => {
		repo = {
			findBySlug: vi.fn(),
			create: vi.fn(),
			findById: vi.fn(),
		};
		service = new SchoolService(repo as any);
		vi.clearAllMocks();
	});

	describe("create", () => {
		it("should create a school successfully", async () => {
			const data = { name: "New School", slug: "new-school" };
			const mockSchool = { id: "1", ...data };

			repo.findBySlug.mockResolvedValue(null);
			repo.create.mockResolvedValue(mockSchool as any);

			const result = await service.create(data);

			expect(repo.findBySlug).toHaveBeenCalledWith(data.slug);
			expect(repo.create).toHaveBeenCalledWith(data);

			expect(result).toEqual({
				success: true,
				message: "School created successfully",
				data: mockSchool,
			});
		});

		it("should throw ConflictError if slug already exists", async () => {
			const data = { name: "Existing School", slug: "existing-school" };
			repo.findBySlug.mockResolvedValue({ id: "1", ...data } as any);

			await expect(service.create(data)).rejects.toThrow(ConflictError);
			expect(repo.create).not.toHaveBeenCalled();
		});

		it("should propagate database errors from findBySlug", async () => {
			const data = { name: "New School", slug: "new-school" };
			const dbError = new Error("Database connection failed");
			repo.findBySlug.mockRejectedValue(dbError);

			await expect(service.create(data)).rejects.toThrow(
				"Database connection failed",
			);
			expect(repo.create).not.toHaveBeenCalled();
		});

		it("should propagate database errors from create", async () => {
			const data = { name: "New School", slug: "new-school" };
			repo.findBySlug.mockResolvedValue(null);
			const dbError = new Error("Failed to create school");
			repo.create.mockRejectedValue(dbError);

			await expect(service.create(data)).rejects.toThrow(
				"Failed to create school",
			);
		});

		it("should handle conflict with existing school that has different name", async () => {
			const data = { name: "New School Name", slug: "existing-slug" };
			const existingSchool = {
				id: "1",
				name: "Different Name",
				slug: "existing-slug",
			};
			repo.findBySlug.mockResolvedValue(existingSchool as any);

			await expect(service.create(data)).rejects.toThrow(ConflictError);
			expect(repo.create).not.toHaveBeenCalled();
		});
	});

	describe("getById", () => {
		it("should return a school if found", async () => {
			const id = "1";
			const mockSchool = { id, name: "Test School", slug: "test-school" };
			repo.findById.mockResolvedValue(mockSchool as any);

			const result = await service.getById(id);

			expect(repo.findById).toHaveBeenCalledWith(id);
			expect(repo.findById).toHaveBeenCalledWith(id);
			expect(result).toEqual({
				success: true,
				message: "Action completed successfully",
				data: mockSchool,
			});
		});

		it("should throw NotFoundError if school not found", async () => {
			const id = "non-existent";
			repo.findById.mockResolvedValue(null);

			await expect(service.getById(id)).rejects.toThrow(NotFoundError);
			await expect(service.getById(id)).rejects.toThrow("not found");
		});

		it("should propagate database errors from findById", async () => {
			const id = "1";
			const dbError = new Error("Database connection failed");
			repo.findById.mockRejectedValue(dbError);

			await expect(service.getById(id)).rejects.toThrow(
				"Database connection failed",
			);
		});

		it("should handle empty string id", async () => {
			const id = "";
			repo.findById.mockResolvedValue(null);

			await expect(service.getById(id)).rejects.toThrow(NotFoundError);
		});

		it("should handle invalid id format", async () => {
			const id = "invalid-id-format-123";
			repo.findById.mockResolvedValue(null);

			await expect(service.getById(id)).rejects.toThrow(NotFoundError);
		});
	});
});

describe("SchoolService platform management", () => {
	const detailRow = {
		id: "s1",
		name: "Green Valley",
		slug: "green-valley",
		onboardingStatus: "COMPLETED" as const,
		createdAt: new Date("2026-01-01T00:00:00.000Z"),
		updatedAt: new Date("2026-02-01T00:00:00.000Z"),
		logo: null,
		address: null,
		website: null,
		_count: { users: 4, classes: 2 },
		users: [{ id: "a1", name: "Admin", email: "a@example.com" }],
	};

	const makeService = () => {
		const repo = {
			findMany: vi.fn(),
			findDetail: vi.fn(),
			countUsersByRole: vi.fn(),
			update: vi.fn(),
			count: vi.fn(),
		};
		return { repo, service: new SchoolService(repo as never) };
	};

	it("lists schools with counts and ISO dates", async () => {
		const { repo, service } = makeService();
		repo.findMany.mockResolvedValue({
			items: [detailRow],
			total: 1,
			page: 1,
			totalPages: 1,
		});
		const result = await service.list({
			page: 1,
			limit: 10,
			status: "PENDING",
			search: "green",
		});
		expect(repo.findMany.mock.calls[0][1].AND).toContainEqual({
			onboardingStatus: "PENDING",
		});
		expect(result.data[0]).toEqual({
			id: "s1",
			name: "Green Valley",
			slug: "green-valley",
			onboardingStatus: "COMPLETED",
			createdAt: "2026-01-01T00:00:00.000Z",
			userCount: 4,
			classCount: 2,
		});
	});

	it("derives completed schools from the totals", async () => {
		const { repo, service } = makeService();
		repo.count
			.mockResolvedValueOnce(10)
			.mockResolvedValueOnce(3)
			.mockResolvedValueOnce(2);
		await expect(service.stats()).resolves.toEqual({
			total: 10,
			pendingOnboarding: 3,
			completed: 7,
			newLast30Days: 2,
		});
	});

	it("returns details with a count for every role", async () => {
		const { repo, service } = makeService();
		repo.findDetail.mockResolvedValue(detailRow);
		repo.countUsersByRole.mockResolvedValue({ schoolAdmin: 1, student: 3 });
		const detail = await service.getDetail("s1");
		expect(detail.usersByRole).toEqual({
			user: 0,
			student: 3,
			teacher: 0,
			schoolAdmin: 1,
			superAdmin: 0,
		});
		expect(detail.admins).toEqual(detailRow.users);
	});

	it("updates a school and clears empty optional fields", async () => {
		const { repo, service } = makeService();
		repo.findDetail.mockResolvedValue(detailRow);
		repo.countUsersByRole.mockResolvedValue({});
		await service.update(
			{
				id: "s1",
				name: "Green Valley School",
				address: "",
				website: "https://gv.example",
				onboardingStatus: "COMPLETED",
			},
			"sa",
		);
		expect(repo.update).toHaveBeenCalledWith("s1", {
			name: "Green Valley School",
			address: null,
			website: "https://gv.example",
			onboardingStatus: "COMPLETED",
		});
	});

	it("reports an unknown school as not found", async () => {
		const { repo, service } = makeService();
		repo.findDetail.mockResolvedValue(null);
		await expect(service.getDetail("nope")).rejects.toThrow(NotFoundError);
		expect(repo.update).not.toHaveBeenCalled();
	});
});

describe("SchoolService.createWithAdmin", () => {
	const actor = { id: "sa", role: "superAdmin" as const };
	const headers = new Headers();
	const input = {
		name: "Green Valley School",
		address: "",
		website: "",
		adminName: "Ravi",
		adminEmail: "ravi@example.com",
	};
	let repo: any;
	let accounts: any;
	let service: SchoolService;

	beforeEach(() => {
		repo = {
			findBySlug: vi.fn().mockResolvedValue(null),
			create: vi.fn().mockResolvedValue({
				id: "s1",
				name: "Green Valley School",
				slug: "green-valley-school",
			}),
			delete: vi.fn(),
		};
		accounts = {
			emailTaken: vi.fn().mockResolvedValue(false),
			create: vi.fn().mockResolvedValue({ user: { id: "u1" }, invited: true }),
		};
		service = new SchoolService(repo, accounts);
	});

	it("creates the school, then its admin linked to it", async () => {
		const result = await service.createWithAdmin(input, actor, headers);
		expect(repo.create).toHaveBeenCalledWith({
			name: "Green Valley School",
			slug: "green-valley-school",
			address: null,
			website: null,
		});
		expect(accounts.create).toHaveBeenCalledWith(
			actor,
			{
				name: "Ravi",
				email: "ravi@example.com",
				role: "schoolAdmin",
				schoolId: "s1",
			},
			headers,
		);
		expect(result).toEqual({
			school: {
				id: "s1",
				name: "Green Valley School",
				slug: "green-valley-school",
			},
			adminId: "u1",
			invited: true,
		});
	});

	it("refuses a used admin email before creating anything", async () => {
		accounts.emailTaken.mockResolvedValue(true);
		await expect(
			service.createWithAdmin(input, actor, headers),
		).rejects.toThrow(ConflictError);
		expect(repo.create).not.toHaveBeenCalled();
	});

	it("removes the school again if the admin can't be created", async () => {
		accounts.create.mockRejectedValue(new Error("boom"));
		await expect(
			service.createWithAdmin(input, actor, headers),
		).rejects.toThrow("boom");
		expect(repo.delete).toHaveBeenCalledWith("s1");
	});

	it("picks the next free slug", async () => {
		repo.findBySlug
			.mockResolvedValueOnce({ id: "x" })
			.mockResolvedValueOnce({ id: "y" })
			.mockResolvedValue(null);
		expect(await service.uniqueSlug("Green Valley")).toBe("green-valley-3");
	});

	it.each([
		["St. Mary's High School!", "st-mary-s-high-school"],
		["  ABC  ", "abc"],
		["É", "school-e"],
		["!!", "school-new"],
	])("slugify(%s) is %s", (name, slug) => {
		expect(slugify(name)).toBe(slug);
	});
});
