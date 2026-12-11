import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	BadRequestError,
	ConflictError,
	ForbiddenError,
	NotFoundError,
} from "@/server/errors";
import type { UserAdminApi } from "./user.admin-api";
import type { ManagedUserRow } from "./user.repo";
import { UserService } from "./user.service";

const actor = { id: "sa", role: "superAdmin" as const };
const headers = new Headers();

const row = (overrides: Partial<ManagedUserRow> = {}): ManagedUserRow => ({
	id: "u1",
	name: "Asha",
	email: "asha@example.com",
	image: null,
	role: "user",
	schoolId: null,
	banned: null,
	banReason: null,
	banExpires: null,
	emailVerified: true,
	createdAt: new Date("2026-01-02T03:04:05.000Z"),
	school: null,
	...overrides,
});

describe("UserService", () => {
	let repo: {
		findById: ReturnType<typeof vi.fn>;
		findMany: ReturnType<typeof vi.fn>;
		countByRole: ReturnType<typeof vi.fn>;
		countBanned: ReturnType<typeof vi.fn>;
		countCreatedSince: ReturnType<typeof vi.fn>;
		emailExists: ReturnType<typeof vi.fn>;
		schoolExists: ReturnType<typeof vi.fn>;
	};
	let api: { [K in keyof UserAdminApi]: ReturnType<typeof vi.fn> };
	let service: UserService;

	beforeEach(() => {
		repo = {
			findById: vi.fn(),
			findMany: vi.fn(),
			countByRole: vi.fn(),
			countBanned: vi.fn(),
			countCreatedSince: vi.fn(),
			emailExists: vi.fn().mockResolvedValue(false),
			schoolExists: vi.fn().mockResolvedValue(true),
		};
		api = {
			createUser: vi.fn().mockResolvedValue({ id: "new" }),
			sendInvite: vi.fn(),
			setRole: vi.fn(),
			banUser: vi.fn(),
			unbanUser: vi.fn(),
			revokeSessions: vi.fn(),
		};
		service = new UserService(repo as never, api as never);
	});

	it("lists users with filters and ISO dates", async () => {
		repo.findMany.mockResolvedValue({
			items: [row({ school: { id: "s1", name: "Green Valley" } })],
			total: 1,
			page: 1,
			totalPages: 1,
		});
		const result = await service.list({
			page: 1,
			limit: 10,
			role: "teacher",
			status: "banned",
			schoolId: "s1",
			search: "ash",
		});
		const where = repo.findMany.mock.calls[0][1];
		expect(where.AND).toEqual(
			expect.arrayContaining([
				{ role: "teacher" },
				{ schoolId: "s1" },
				{ banned: true },
			]),
		);
		expect(result.data[0]).toMatchObject({
			banned: false,
			createdAt: "2026-01-02T03:04:05.000Z",
			school: { id: "s1", name: "Green Valley" },
		});
		expect(result.meta).toEqual({ total: 1, page: 1, totalPages: 1 });
	});

	it("reports a count for every role", async () => {
		repo.countByRole.mockResolvedValue({ user: 3, superAdmin: 1 });
		repo.countBanned.mockResolvedValue(2);
		repo.countCreatedSince.mockResolvedValue(1);
		const stats = await service.stats();
		expect(stats.byRole).toEqual({
			user: 3,
			student: 0,
			teacher: 0,
			schoolAdmin: 0,
			superAdmin: 1,
		});
		expect(stats).toMatchObject({ total: 4, banned: 2, newLast7Days: 1 });
	});

	describe("setRole", () => {
		it("changes the role and signs the user out", async () => {
			repo.findById
				.mockResolvedValueOnce(row({ schoolId: "s1" }))
				.mockResolvedValueOnce(row({ schoolId: "s1", role: "schoolAdmin" }));
			const result = await service.setRole(
				actor,
				{ id: "u1", role: "schoolAdmin" },
				headers,
			);
			expect(api.setRole).toHaveBeenCalledWith("u1", "schoolAdmin", headers);
			expect(api.revokeSessions).toHaveBeenCalledWith("u1", headers);
			expect(result.role).toBe("schoolAdmin");
		});

		it("refuses a school role for a user without a school", async () => {
			repo.findById.mockResolvedValue(row());
			await expect(
				service.setRole(actor, { id: "u1", role: "schoolAdmin" }, headers),
			).rejects.toThrow(BadRequestError);
			expect(api.setRole).not.toHaveBeenCalled();
		});

		it("refuses to change your own role", async () => {
			await expect(
				service.setRole(actor, { id: "sa", role: "user" }, headers),
			).rejects.toThrow(ForbiddenError);
			expect(repo.findById).not.toHaveBeenCalled();
		});

		it("does nothing when the role is unchanged", async () => {
			repo.findById.mockResolvedValue(row());
			await service.setRole(actor, { id: "u1", role: "user" }, headers);
			expect(api.setRole).not.toHaveBeenCalled();
			expect(api.revokeSessions).not.toHaveBeenCalled();
		});
	});

	describe("ban", () => {
		it("bans for a number of days", async () => {
			repo.findById.mockResolvedValue(row());
			await service.ban(
				actor,
				{ id: "u1", banReason: "Spam", banDays: 7 },
				headers,
			);
			expect(api.banUser).toHaveBeenCalledWith(
				"u1",
				{ banReason: "Spam", banExpiresIn: 7 * 24 * 60 * 60 },
				headers,
			);
		});

		it("refuses to ban a super admin", async () => {
			repo.findById.mockResolvedValue(row({ id: "sa2", role: "superAdmin" }));
			await expect(service.ban(actor, { id: "sa2" }, headers)).rejects.toThrow(
				ForbiddenError,
			);
			expect(api.banUser).not.toHaveBeenCalled();
		});
	});

	it("unbans and revokes sessions through Better Auth", async () => {
		repo.findById.mockResolvedValue(row());
		await service.unban(actor, "u1", headers);
		await service.revokeSessions(actor, "u1", headers);
		expect(api.unbanUser).toHaveBeenCalledWith("u1", headers);
		expect(api.revokeSessions).toHaveBeenCalledWith("u1", headers);
	});

	it("won't lift a ban the school set by deactivating a teacher", async () => {
		repo.findById.mockResolvedValue(
			row({ banned: true, banReason: "Deactivated by school" }),
		);
		await expect(service.unban(actor, "u1", headers)).rejects.toThrow(
			BadRequestError,
		);
		expect(api.unbanUser).not.toHaveBeenCalled();
	});

	it("reports unknown users as not found", async () => {
		repo.findById.mockResolvedValue(null);
		await expect(service.unban(actor, "nope", headers)).rejects.toThrow(
			NotFoundError,
		);
	});

	describe("create", () => {
		const input = {
			name: "Ravi",
			email: "ravi@example.com",
			role: "schoolAdmin" as const,
			schoolId: "s1",
		};

		it("creates a school admin and sends the invitation", async () => {
			repo.findById.mockResolvedValue(
				row({ id: "new", role: "schoolAdmin", emailVerified: false }),
			);
			const result = await service.create(actor, input, headers);
			expect(api.createUser).toHaveBeenCalledWith(
				{
					name: "Ravi",
					email: "ravi@example.com",
					role: "schoolAdmin",
					schoolId: "s1",
				},
				headers,
			);
			expect(api.sendInvite).toHaveBeenCalledWith("new");
			expect(result).toMatchObject({ invited: true, user: { id: "new" } });
		});

		it("drops the school for roles that don't belong to one", async () => {
			repo.findById.mockResolvedValue(row({ id: "new", role: "superAdmin" }));
			await service.create(
				actor,
				{ ...input, role: "superAdmin", schoolId: "s1" },
				headers,
			);
			expect(api.createUser.mock.calls[0][0].schoolId).toBeUndefined();
			expect(repo.schoolExists).not.toHaveBeenCalled();
		});

		it("keeps the account but reports a failed invitation", async () => {
			repo.findById.mockResolvedValue(row({ id: "new" }));
			api.sendInvite.mockRejectedValue(new Error("smtp down"));
			const result = await service.create(actor, input, headers);
			expect(result.invited).toBe(false);
		});

		it("refuses an email that is already used", async () => {
			repo.emailExists.mockResolvedValue(true);
			await expect(service.create(actor, input, headers)).rejects.toThrow(
				ConflictError,
			);
			expect(api.createUser).not.toHaveBeenCalled();
		});

		it("refuses an unknown school", async () => {
			repo.schoolExists.mockResolvedValue(false);
			await expect(service.create(actor, input, headers)).rejects.toThrow(
				NotFoundError,
			);
			expect(api.createUser).not.toHaveBeenCalled();
		});

		it("refuses anyone but a super admin", async () => {
			await expect(
				service.create({ id: "x", role: "schoolAdmin" }, input, headers),
			).rejects.toThrow(ForbiddenError);
		});
	});

	describe("resendInvite", () => {
		it("re-sends to a user who hasn't set a password", async () => {
			repo.findById.mockResolvedValue(row({ emailVerified: false }));
			await service.resendInvite(actor, "u1");
			expect(api.sendInvite).toHaveBeenCalledWith("u1");
		});

		it("refuses once the account is set up", async () => {
			repo.findById.mockResolvedValue(row({ emailVerified: true }));
			await expect(service.resendInvite(actor, "u1")).rejects.toThrow(
				BadRequestError,
			);
			expect(api.sendInvite).not.toHaveBeenCalled();
		});
	});
});
