import "server-only";
import { ROLES } from "@/config/roles";
import type { Prisma } from "@/generated/prisma/client";
import {
	BadRequestError,
	ConflictError,
	EmailNotSentError,
	ForbiddenError,
	NotFoundError,
} from "@/server/errors";
import { logger } from "@/server/logger";
import type { UserAdminApi } from "./user.admin-api";
import {
	type Actor,
	banDenialReason,
	canManageUsers,
	inviteDenialReason,
	manageDenialReason,
	roleDenialReason,
	unbanDenialReason,
} from "./user.policy";
import type { ManagedUserRow, UserRepository } from "./user.repo";
import type {
	TBanUser,
	TCreateUser,
	TManagedUser,
	TSetRole,
	TUserFilter,
	TUserStats,
} from "./user.schema";

export type { Actor };

/** Success message that says whether the invitation email went out. */
export function inviteMessage(done: string, { invited }: { invited: boolean }) {
	return invited
		? `${done}. An invitation email was sent to set a password.`
		: `${done}, but the invitation email couldn't be sent. Use "Resend invitation" on the Users page.`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Platform user management on top of Better Auth's admin API.
 * - Nobody acts on their own account here (use Settings / Log out).
 * - School roles need a school; super admins can't be banned.
 * Rules: user.policy.ts. Better Auth also checks the actor's permissions.
 */
export class UserService {
	constructor(
		private readonly userRepository: Pick<
			UserRepository,
			| "findById"
			| "findMany"
			| "countByRole"
			| "countBanned"
			| "countCreatedSince"
			| "emailExists"
			| "schoolExists"
		>,
		private readonly adminApi: UserAdminApi,
	) {}

	async list(filter: TUserFilter) {
		const { items, total, page, totalPages } =
			await this.userRepository.findMany(
				{ page: filter.page, limit: filter.limit },
				this.buildWhereClause(filter),
			);
		return {
			data: items.map(this.formatToOutput),
			meta: { total, page, totalPages },
		};
	}

	async stats(now = new Date()): Promise<TUserStats> {
		const [counts, banned, newLast7Days] = await Promise.all([
			this.userRepository.countByRole(),
			this.userRepository.countBanned(),
			this.userRepository.countCreatedSince(
				new Date(now.getTime() - 7 * DAY_MS),
			),
		]);
		// Every role present, so the UI never sees undefined counts.
		const byRole = Object.fromEntries(
			ROLES.map((role) => [role, counts[role] ?? 0]),
		) as TUserStats["byRole"];
		const total = Object.values(byRole).reduce((sum, n) => sum + n, 0);
		return { total, byRole, banned, newLast7Days };
	}

	/** True if an account already uses this email (any letter case). */
	emailTaken(email: string) {
		return this.userRepository.emailExists(email);
	}

	/**
	 * Creates an account and emails the person an invitation to set their
	 * password. `invited` is false if that email failed (the account stays;
	 * use resendInvite).
	 */
	async create(actor: Actor, input: TCreateUser, headers: Headers) {
		if (!canManageUsers(actor))
			throw new ForbiddenError("Only super admins can manage users");
		// Only school admins belong to a school here.
		const schoolId = input.role === "schoolAdmin" ? input.schoolId : undefined;
		if (input.role === "schoolAdmin" && !schoolId)
			throw new BadRequestError("Choose the school this admin runs");
		if (schoolId && !(await this.userRepository.schoolExists(schoolId)))
			throw new NotFoundError("School not found");
		if (await this.userRepository.emailExists(input.email))
			throw new ConflictError("An account with this email already exists");

		const { id } = await this.adminApi.createUser(
			{ name: input.name, email: input.email, role: input.role, schoolId },
			headers,
		);
		logger.info(
			{ userId: id, role: input.role, schoolId, by: actor.id },
			"User created",
		);
		const invited = await this.invite(id);
		return { user: await this.getOrThrow(id), invited };
	}

	/** Sends a new invitation to someone who hasn't set their password yet. */
	async resendInvite(actor: Actor, id: string) {
		const target = await this.getTarget(actor, id);
		const denial = inviteDenialReason(target);
		if (denial) throw new BadRequestError(denial);
		if (!(await this.invite(id))) throw new EmailNotSentError();
	}

	async setRole(actor: Actor, { id, role }: TSetRole, headers: Headers) {
		const target = await this.getTarget(actor, id);
		const denial = roleDenialReason(target, role);
		if (denial) throw new BadRequestError(denial);
		if (target.role === role) return this.formatToOutput(target);
		await this.adminApi.setRole(id, role, headers);
		// Sign them out so every open tab picks up the new role.
		await this.adminApi.revokeSessions(id, headers);
		logger.info(
			{ userId: id, from: target.role, to: role, by: actor.id },
			"User role changed",
		);
		return this.getOrThrow(id);
	}

	async ban(
		actor: Actor,
		{ id, banReason, banDays }: TBanUser,
		headers: Headers,
	) {
		const target = await this.getTarget(actor, id);
		const denial = banDenialReason(target);
		if (denial) throw new ForbiddenError(denial);
		await this.adminApi.banUser(
			id,
			{
				banReason: banReason || undefined,
				banExpiresIn: banDays ? banDays * 24 * 60 * 60 : undefined,
			},
			headers,
		);
		logger.info({ userId: id, by: actor.id, banDays }, "User banned");
		return this.getOrThrow(id);
	}

	async unban(actor: Actor, id: string, headers: Headers) {
		const target = await this.getTarget(actor, id);
		const denial = unbanDenialReason(target);
		if (denial) throw new BadRequestError(denial);
		await this.adminApi.unbanUser(id, headers);
		logger.info({ userId: id, by: actor.id }, "User unbanned");
		return this.getOrThrow(id);
	}

	async revokeSessions(actor: Actor, id: string, headers: Headers) {
		await this.getTarget(actor, id);
		await this.adminApi.revokeSessions(id, headers);
		logger.info({ userId: id, by: actor.id }, "User sessions revoked");
	}

	/** Emails an invitation; logs and returns false if sending fails. */
	private async invite(userId: string) {
		try {
			await this.adminApi.sendInvite(userId);
			logger.info({ userId }, "Invitation email sent");
			return true;
		} catch (err) {
			logger.error({ err, userId }, "Invitation email failed");
			return false;
		}
	}

	/** Loads a user the actor is allowed to manage (rules: user.policy.ts). */
	private async getTarget(actor: Actor, id: string) {
		if (actor.id === id)
			throw new ForbiddenError("You can't change your own account here");
		const target = await this.userRepository.findById(id);
		if (!target) throw new NotFoundError("User not found");
		const denial = manageDenialReason(actor, target);
		if (denial) throw new ForbiddenError(denial);
		return target;
	}

	private async getOrThrow(id: string) {
		const user = await this.userRepository.findById(id);
		if (!user) throw new NotFoundError("User not found");
		return this.formatToOutput(user);
	}

	private buildWhereClause(filter: TUserFilter): Prisma.UserWhereInput {
		const and: Prisma.UserWhereInput[] = [];
		if (filter.role) and.push({ role: filter.role });
		if (filter.schoolId) and.push({ schoolId: filter.schoolId });
		if (filter.status === "banned") and.push({ banned: true });
		if (filter.status === "active")
			and.push({ OR: [{ banned: false }, { banned: null }] });
		if (filter.search)
			and.push({
				OR: [
					{ name: { contains: filter.search, mode: "insensitive" } },
					{ email: { contains: filter.search, mode: "insensitive" } },
				],
			});
		return { AND: and };
	}

	private formatToOutput(user: ManagedUserRow): TManagedUser {
		return {
			id: user.id,
			name: user.name,
			email: user.email,
			image: user.image,
			role: user.role,
			banned: Boolean(user.banned),
			banReason: user.banReason,
			banExpires: user.banExpires?.toISOString() ?? null,
			emailVerified: Boolean(user.emailVerified),
			createdAt: user.createdAt.toISOString(),
			school: user.school,
		};
	}
}
