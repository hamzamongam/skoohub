import { z } from "zod";
import { UserRoleSchema } from "@/config/roles";
import { SEARCH_MAX_LENGTH } from "@/lib/search-params";

/** A user as shown in user management. Dates are ISO strings. */
export const ManagedUserSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.string(),
	image: z.string().nullable(),
	role: UserRoleSchema,
	banned: z.boolean(),
	banReason: z.string().nullable(),
	banExpires: z.iso.datetime().nullable(),
	emailVerified: z.boolean(),
	createdAt: z.iso.datetime(),
	school: z.object({ id: z.string(), name: z.string() }).nullable(),
});

export const UserFilterSchema = z.object({
	search: z.string().trim().max(SEARCH_MAX_LENGTH).optional(),
	role: UserRoleSchema.optional(),
	status: z.enum(["active", "banned"]).optional(),
	/** Only users of this school (school detail page). */
	schoolId: z.string().optional(),
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(10),
});

/** A person's name. It appears in emails, so links and HTML are refused. */
export const PersonNameSchema = z
	.string()
	.trim()
	.min(2, "Name must be at least 2 characters")
	.max(100, "Name is too long")
	.refine(
		(value) => !/[<>]|:\/\/|www\./i.test(value),
		"Name can't contain links or HTML",
	);

/**
 * Roles a super admin can create directly. Teachers and students are added
 * by their school (they also need a teacher or student profile).
 */
export const CREATABLE_ROLES = ["user", "schoolAdmin", "superAdmin"] as const;

/** New account; the person gets an email to set their own password. */
export const CreateUserSchema = z
	.object({
		name: PersonNameSchema,
		email: z.email("Enter a valid email address").trim().toLowerCase(),
		role: z.enum(CREATABLE_ROLES),
		/** Required for school admins; ignored for other roles. */
		schoolId: z.string().optional(),
	})
	.refine((value) => value.role !== "schoolAdmin" || !!value.schoolId, {
		message: "Choose the school this admin runs",
		path: ["schoolId"],
	});

export const CreateUserResultSchema = z.object({
	user: ManagedUserSchema,
	/** False when the invitation email couldn't be sent (resend it later). */
	invited: z.boolean(),
});

// Teachers and students need a profile their school creates (Staff, Admission),
// so a super admin can't give those roles here.
export const SetRoleSchema = z.object({
	id: z.string(),
	role: z.enum(CREATABLE_ROLES),
});

export const BanUserSchema = z.object({
	id: z.string(),
	banReason: z.string().trim().max(300).optional(),
	/** Ban length in days; omit for a permanent ban. */
	banDays: z.number().int().min(1).max(3650).optional(),
});

export const UserIdSchema = z.object({ id: z.string() });

export const UserStatsSchema = z.object({
	total: z.number(),
	byRole: z.record(UserRoleSchema, z.number()),
	banned: z.number(),
	newLast7Days: z.number(),
});

export type TManagedUser = z.infer<typeof ManagedUserSchema>;
export type TUserFilter = z.infer<typeof UserFilterSchema>;
export type TCreateUser = z.infer<typeof CreateUserSchema>;
export type TCreatableRole = (typeof CREATABLE_ROLES)[number];
export type TSetRole = z.infer<typeof SetRoleSchema>;
export type TBanUser = z.infer<typeof BanUserSchema>;
export type TUserStats = z.infer<typeof UserStatsSchema>;
