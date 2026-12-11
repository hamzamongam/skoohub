import { beforeEach, describe, expect, it, vi } from "vitest";
import { BadRequestError, ConflictError, NotFoundError } from "@/server/errors";
import type { TeacherRow } from "./teacher.repo";
import { TeacherService } from "./teacher.service";

vi.mock("server-only", () => ({}));

const row = (overrides: Partial<TeacherRow> = {}): TeacherRow => ({
	id: "t1",
	isActive: true,
	user: {
		id: "u1",
		name: "Anita",
		email: "anita@example.com",
		image: null,
		emailVerified: false,
	},
	classTeacherOf: null,
	_count: { classSubjects: 2 },
	...overrides,
});

describe("TeacherService", () => {
	let repo: Record<string, ReturnType<typeof vi.fn>>;
	let accounts: {
		create: ReturnType<typeof vi.fn>;
		sendInvite: ReturnType<typeof vi.fn>;
		setPassword: ReturnType<typeof vi.fn>;
	};
	let service: TeacherService;

	beforeEach(() => {
		repo = {
			list: vi.fn(),
			findById: vi.fn(),
			create: vi.fn().mockResolvedValue(row()),
			emailExists: vi.fn().mockResolvedValue(false),
			deleteUser: vi.fn(),
			setActive: vi.fn(),
			afterPasswordSet: vi.fn(),
			rename: vi.fn(),
		};
		accounts = {
			create: vi.fn().mockResolvedValue({ id: "u1" }),
			sendInvite: vi.fn(),
			setPassword: vi.fn(),
		};
		service = new TeacherService(repo as never, accounts as never);
	});

	it("creates the account and teacher, then invites", async () => {
		const result = await service.create("s1", {
			name: "Anita",
			email: "anita@example.com",
		});
		expect(accounts.create).toHaveBeenCalledWith({
			name: "Anita",
			email: "anita@example.com",
			schoolId: "s1",
		});
		expect(repo.create).toHaveBeenCalledWith("s1", "u1");
		expect(accounts.sendInvite).toHaveBeenCalledWith("u1");
		expect(result).toMatchObject({
			invited: true,
			teacher: { id: "t1", subjectCount: 2, user: { emailVerified: false } },
		});
	});

	it("refuses an email that already has an account", async () => {
		repo.emailExists.mockResolvedValue(true);
		await expect(
			service.create("s1", { name: "A", email: "a@example.com" }),
		).rejects.toThrow(ConflictError);
		expect(accounts.create).not.toHaveBeenCalled();
	});

	it("removes the account if the teacher record fails", async () => {
		repo.create.mockRejectedValue(new Error("db"));
		await expect(
			service.create("s1", { name: "A", email: "a@example.com" }),
		).rejects.toThrow("db");
		expect(repo.deleteUser).toHaveBeenCalledWith("u1");
	});

	it("reports a failed invitation without failing", async () => {
		accounts.sendInvite.mockRejectedValue(new Error("smtp"));
		const result = await service.create("s1", {
			name: "A",
			email: "a@example.com",
		});
		expect(result.invited).toBe(false);
	});

	it("only manages its own school's teachers", async () => {
		repo.findById.mockResolvedValue(null);
		await expect(service.setActive("s1", "other", false)).rejects.toThrow(
			NotFoundError,
		);
		expect(repo.findById).toHaveBeenCalledWith("s1", "other");
	});

	it("deactivates through the repo, once", async () => {
		repo.findById.mockResolvedValue(row());
		repo.setActive.mockResolvedValue(row({ isActive: false }));
		const result = await service.setActive("s1", "t1", false);
		expect(repo.setActive).toHaveBeenCalledWith("t1", "u1", false);
		expect(result.isActive).toBe(false);

		repo.findById.mockResolvedValue(row({ isActive: false }));
		repo.setActive.mockClear();
		await service.setActive("s1", "t1", false);
		expect(repo.setActive).not.toHaveBeenCalled();
	});

	it("sends the invitation before setup and a reset link after", async () => {
		repo.findById.mockResolvedValue(row());
		expect(await service.sendPasswordLink("s1", "t1")).toBe("invitation");
		expect(accounts.sendInvite).toHaveBeenCalledWith("u1");

		repo.findById.mockResolvedValue(
			row({ user: { ...row().user, emailVerified: true } }),
		);
		expect(await service.sendPasswordLink("s1", "t1")).toBe("reset");
	});

	it("sets a password, marks the account set up and signs them out", async () => {
		repo.findById.mockResolvedValue(row());
		await service.setPassword("s1", "t1", "NewPass123!");
		expect(accounts.setPassword).toHaveBeenCalledWith("u1", "NewPass123!");
		expect(repo.afterPasswordSet).toHaveBeenCalledWith("u1");
	});

	it("refuses password changes for a deactivated teacher", async () => {
		repo.findById.mockResolvedValue(row({ isActive: false }));
		await expect(
			service.setPassword("s1", "t1", "NewPass123!"),
		).rejects.toThrow(BadRequestError);
		await expect(service.sendPasswordLink("s1", "t1")).rejects.toThrow(
			BadRequestError,
		);
		expect(accounts.setPassword).not.toHaveBeenCalled();
	});

	it("only changes passwords of its own school's teachers", async () => {
		repo.findById.mockResolvedValue(null);
		await expect(
			service.setPassword("s1", "other", "NewPass123!"),
		).rejects.toThrow(NotFoundError);
		expect(accounts.setPassword).not.toHaveBeenCalled();
	});

	it("renames only its own school's teachers", async () => {
		repo.findById.mockResolvedValue(row());
		await service.rename("s1", "t1", "Anita Rao");
		expect(repo.rename).toHaveBeenCalledWith("u1", "Anita Rao");
		repo.findById.mockResolvedValue(null);
		await expect(service.rename("s1", "other", "X Y")).rejects.toThrow(
			NotFoundError,
		);
	});
});
