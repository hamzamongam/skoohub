import "server-only";
import type { Prisma, PrismaClient, UserRole } from "@/generated/prisma/client";
import { paginate } from "@/server/utils/pagination";

/** Fields user management reads (never password hashes or tokens). */
const userSelect = {
	id: true,
	name: true,
	email: true,
	image: true,
	role: true,
	schoolId: true,
	banned: true,
	banReason: true,
	banExpires: true,
	emailVerified: true,
	createdAt: true,
	school: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

const NEWEST_FIRST: Prisma.UserOrderByWithRelationInput[] = [
	{ createdAt: "desc" },
	{ id: "desc" },
];

export type ManagedUserRow = Prisma.UserGetPayload<{
	select: typeof userSelect;
}>;

/**
 * Read access to users across all schools (not tenant-scoped: super admins
 * only). Writes go through Better Auth (see UserService).
 */
export class UserRepository {
	constructor(private readonly prisma: PrismaClient) {}

	findById(id: string) {
		return this.prisma.user.findUnique({ where: { id }, select: userSelect });
	}

	findMany(
		options: { page: number; limit: number },
		where: Prisma.UserWhereInput,
	) {
		return paginate(
			{
				findMany: (args) =>
					this.prisma.user.findMany({ ...args, select: userSelect }),
				count: (args) => this.prisma.user.count(args),
			},
			options,
			{ where, orderBy: NEWEST_FIRST },
		);
	}

	async countByRole(): Promise<Partial<Record<UserRole, number>>> {
		const groups = await this.prisma.user.groupBy({
			by: ["role"],
			_count: { _all: true },
		});
		return Object.fromEntries(groups.map((g) => [g.role, g._count._all]));
	}

	async emailExists(email: string) {
		const user = await this.prisma.user.findFirst({
			where: { email: { equals: email, mode: "insensitive" } },
			select: { id: true },
		});
		return user !== null;
	}

	async schoolExists(id: string) {
		const school = await this.prisma.school.findUnique({
			where: { id },
			select: { id: true },
		});
		return school !== null;
	}

	countBanned() {
		return this.prisma.user.count({ where: { banned: true } });
	}

	countCreatedSince(since: Date) {
		return this.prisma.user.count({ where: { createdAt: { gte: since } } });
	}
}
