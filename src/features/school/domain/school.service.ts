import "server-only";
import { ROLES, type TUserRole } from "@/config/roles";
import type { Prisma } from "@/generated/prisma/client";
import { ConflictError, NotFoundError } from "@/server/errors";
import { logger } from "@/server/logger";
import { toSuccessResponse } from "@/server/orpc/utils";
import type {
	ManagedSchoolRow,
	SchoolDetailRow,
	SchoolRepository,
} from "./school.repo";
import type {
	TCreateSchool,
	TManagedSchool,
	TSchoolDetail,
	TSchoolFilter,
	TSchoolStats,
	TUpdateSchool,
} from "./school.schema";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Account creation SchoolService needs (UserService; a fake in tests). */
export interface SchoolAccounts {
	emailTaken(email: string): Promise<boolean>;
	create(
		actor: { id: string; role: TUserRole },
		input: {
			name: string;
			email: string;
			role: "schoolAdmin";
			schoolId: string;
		},
		headers: Headers,
	): Promise<{ user: { id: string }; invited: boolean }>;
}

/** URL slug from a school name: lowercase letters, digits and dashes. */
export function slugify(name: string) {
	const slug = name
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 60);
	return slug.length >= 3 ? slug : `school-${slug || "new"}`;
}

/**
 * SchoolService manages school-specific business logic, including creation,
 * validation, and retrieval of school entities.
 */
export class SchoolService {
	constructor(
		private repo: SchoolRepository,
		/** Needed only by createWithAdmin. */
		private accounts?: SchoolAccounts,
	) {}

	/**
	 * Creates a school and its first admin, who gets an invitation email
	 * (super admins). If the admin can't be created, the school is removed
	 * again so no school is left without an admin.
	 */
	async createWithAdmin(
		input: TCreateSchool,
		actor: { id: string; role: TUserRole },
		headers: Headers,
	) {
		if (!this.accounts) throw new Error("SchoolService has no accounts");
		// Checked first so a taken email doesn't create a school.
		if (await this.accounts.emailTaken(input.adminEmail))
			throw new ConflictError("An account with this email already exists");

		const school = await this.repo.create({
			name: input.name,
			slug: await this.uniqueSlug(input.name),
			address: input.address || null,
			website: input.website || null,
		});
		try {
			const { user, invited } = await this.accounts.create(
				actor,
				{
					name: input.adminName,
					email: input.adminEmail,
					role: "schoolAdmin",
					schoolId: school.id,
				},
				headers,
			);
			logger.info(
				{ schoolId: school.id, adminId: user.id, by: actor.id },
				"School created with admin",
			);
			return {
				school: { id: school.id, name: school.name, slug: school.slug },
				adminId: user.id,
				invited,
			};
		} catch (err) {
			await this.repo.delete(school.id);
			logger.warn(
				{ schoolId: school.id },
				"Removed new school: its admin could not be created",
			);
			throw err;
		}
	}

	/** First free slug for a name: "green-valley", then "green-valley-2", ... */
	async uniqueSlug(name: string) {
		const base = slugify(name);
		for (let n = 1; n <= 50; n++) {
			const slug = n === 1 ? base : `${base}-${n}`;
			if (!(await this.repo.findBySlug(slug))) return slug;
		}
		return `${base}-${crypto.randomUUID().slice(0, 8)}`;
	}

	/**
	 * Creates a new school/tenant.
	 * @param data - The school name and unique URL slug.
	 * @throws {ConflictError} if the slug is already taken.
	 * @returns The created School object.
	 */
	async create(data: {
		name: string;
		slug: string;
		logo?: string;
		address?: string;
		website?: string;
	}) {
		logger.debug({ slug: data.slug }, "Creating school");
		const existing = await this.repo.findBySlug(data.slug);
		if (existing) {
			logger.warn(
				{ slug: data.slug },
				"School creation failed: slug already exists",
			);
			throw new ConflictError(`School with slug "${data.slug}" already exists`);
		}
		const school = await this.repo.create(data);
		logger.info(
			{ schoolId: school.id, slug: data.slug },
			"School created successfully",
		);
		return toSuccessResponse(school, "School created successfully");
	}

	/** Removes a school (used to undo a sign-up that failed half way). */
	async delete(id: string) {
		await this.repo.delete(id);
		logger.warn({ schoolId: id }, "School deleted");
	}

	/**
	 * Retrieves a school by its ID.
	 * @param id - The unique ID of the school.
	 * @throws {NotFoundError} if no school exists with that ID.
	 * @returns The School object.
	 */
	async getById(id: string) {
		logger.debug({ schoolId: id }, "Fetching school by ID");
		const school = await this.repo.findById(id);
		if (!school) {
			logger.warn({ schoolId: id }, "School not found");
			throw new NotFoundError(`School with ID "${id}" not found`);
		}
		return toSuccessResponse(school);
	}

	async getBySlug(slug: string) {
		logger.debug({ slug }, "Fetching school by slug");
		const school = await this.repo.findBySlug(slug);
		if (!school) {
			logger.warn({ slug }, "School not found");
			throw new NotFoundError(`School with slug "${slug}" not found`);
		}
		return toSuccessResponse(school);
	}

	// ---- Platform management (super admins only; see school.router.ts).

	async list(filter: TSchoolFilter) {
		const { items, total, page, totalPages } = await this.repo.findMany(
			{ page: filter.page, limit: filter.limit },
			this.buildWhereClause(filter),
		);
		return {
			data: items.map(toManagedSchool),
			meta: { total, page, totalPages },
		};
	}

	async stats(now = new Date()): Promise<TSchoolStats> {
		const [total, pendingOnboarding, newLast30Days] = await Promise.all([
			this.repo.count(),
			this.repo.count({ onboardingStatus: "PENDING" }),
			this.repo.count({
				createdAt: { gte: new Date(now.getTime() - 30 * DAY_MS) },
			}),
		]);
		return {
			total,
			pendingOnboarding,
			completed: total - pendingOnboarding,
			newLast30Days,
		};
	}

	async getDetail(id: string): Promise<TSchoolDetail> {
		const school = await this.repo.findDetail(id);
		if (!school) throw new NotFoundError("School not found");
		const counts = await this.repo.countUsersByRole(id);
		return toSchoolDetail(school, counts);
	}

	async update(
		{ id, name, address, website, onboardingStatus }: TUpdateSchool,
		actorId: string,
	) {
		await this.getDetail(id);
		await this.repo.update(id, {
			name,
			address: address || null,
			website: website || null,
			onboardingStatus,
		});
		logger.info({ schoolId: id, by: actorId }, "School updated by admin");
		return this.getDetail(id);
	}

	private buildWhereClause(filter: TSchoolFilter): Prisma.SchoolWhereInput {
		const and: Prisma.SchoolWhereInput[] = [];
		if (filter.status) and.push({ onboardingStatus: filter.status });
		if (filter.search)
			and.push({
				OR: [
					{ name: { contains: filter.search, mode: "insensitive" } },
					{ slug: { contains: filter.search, mode: "insensitive" } },
				],
			});
		return { AND: and };
	}
}

function toManagedSchool(school: ManagedSchoolRow): TManagedSchool {
	return {
		id: school.id,
		name: school.name,
		slug: school.slug,
		onboardingStatus: school.onboardingStatus,
		createdAt: school.createdAt.toISOString(),
		userCount: school._count.users,
		classCount: school._count.classes,
	};
}

function toSchoolDetail(
	school: SchoolDetailRow,
	counts: Partial<Record<(typeof ROLES)[number], number>>,
): TSchoolDetail {
	return {
		...toManagedSchool(school),
		logo: school.logo,
		address: school.address,
		website: school.website,
		updatedAt: school.updatedAt.toISOString(),
		// Every role present, so the UI never sees undefined counts.
		usersByRole: Object.fromEntries(
			ROLES.map((role) => [role, counts[role] ?? 0]),
		) as TSchoolDetail["usersByRole"],
		admins: school.users,
	};
}
