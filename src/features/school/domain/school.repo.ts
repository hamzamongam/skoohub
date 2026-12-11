import "server-only";
import { DEFAULT_SUBJECTS } from "@/features/subject/domain/subject.schema";
import type { Prisma, PrismaClient, UserRole } from "@/generated/prisma/client";
import { paginate } from "@/server/utils/pagination";

/** Fields for the platform school list. */
const managedSchoolSelect = {
	id: true,
	name: true,
	slug: true,
	onboardingStatus: true,
	createdAt: true,
	_count: { select: { users: true, classes: true } },
} satisfies Prisma.SchoolSelect;

/** Detail adds the profile and the school's admins. */
const schoolDetailSelect = {
	...managedSchoolSelect,
	logo: true,
	address: true,
	website: true,
	updatedAt: true,
	users: {
		where: { role: "schoolAdmin" },
		select: { id: true, name: true, email: true },
		orderBy: { createdAt: "asc" },
	},
} satisfies Prisma.SchoolSelect;

export type ManagedSchoolRow = Prisma.SchoolGetPayload<{
	select: typeof managedSchoolSelect;
}>;
export type SchoolDetailRow = Prisma.SchoolGetPayload<{
	select: typeof schoolDetailSelect;
}>;

const NEWEST_FIRST: Prisma.SchoolOrderByWithRelationInput[] = [
	{ createdAt: "desc" },
	{ id: "desc" },
];

/**
 * SchoolRepository manages direct database operations for School entities.
 */
export class SchoolRepository {
	constructor(private readonly prisma: PrismaClient) {}

	/**
	 * Creates a new school entry.
	 * @param data - School name and slug.
	 */
	async create(data: {
		name: string;
		slug: string;
		logo?: string | null;
		address?: string | null;
		website?: string | null;
	}) {
		// Default subjects are added once, here. The school may delete them
		// later, so nothing re-creates them afterwards.
		return await this.prisma.school.create({
			data: {
				...data,
				subjects: {
					create: DEFAULT_SUBJECTS.map((name) => ({ name })),
				},
			},
		});
	}

	/**
	 * Finds a school by its unique URL slug.
	 * @param slug - The URL-friendly identifier.
	 */
	async findBySlug(slug: string) {
		return await this.prisma.school.findUnique({
			where: { slug },
		});
	}

	/**
	 * Finds a school by its primary unique ID.
	 * @param id - The CUID or UUID of the school.
	 */
	async findById(id: string) {
		return await this.prisma.school.findUnique({
			where: { id },
		});
	}

	// ---- Platform management: across all schools (super admins only).

	findMany(
		options: { page: number; limit: number },
		where: Prisma.SchoolWhereInput,
	) {
		return paginate(
			{
				findMany: (args) =>
					this.prisma.school.findMany({ ...args, select: managedSchoolSelect }),
				count: (args) => this.prisma.school.count(args),
			},
			options,
			{ where, orderBy: NEWEST_FIRST },
		);
	}

	findDetail(id: string) {
		return this.prisma.school.findUnique({
			where: { id },
			select: schoolDetailSelect,
		});
	}

	async countUsersByRole(
		schoolId: string,
	): Promise<Partial<Record<UserRole, number>>> {
		const groups = await this.prisma.user.groupBy({
			by: ["role"],
			where: { schoolId },
			_count: { _all: true },
		});
		return Object.fromEntries(groups.map((g) => [g.role, g._count._all]));
	}

	update(
		id: string,
		data: Pick<
			Prisma.SchoolUpdateInput,
			"name" | "address" | "website" | "onboardingStatus"
		>,
	) {
		return this.prisma.school.update({ where: { id }, data });
	}

	/** Removes a school that was just created (no members or data yet). */
	delete(id: string) {
		return this.prisma.school.delete({ where: { id } });
	}

	count(where: Prisma.SchoolWhereInput = {}) {
		return this.prisma.school.count({ where });
	}
}
