import { z } from "zod";
import { UserRoleSchema } from "@/config/roles";
import { PersonNameSchema } from "@/features/user/domain/user.schema";
import { SEARCH_MAX_LENGTH } from "@/lib/search-params";

export const OnboardingStatusSchema = z.enum(["PENDING", "COMPLETED"]);

/** A school as listed in platform management. Dates are ISO strings. */
export const ManagedSchoolSchema = z.object({
	id: z.string(),
	name: z.string(),
	slug: z.string(),
	onboardingStatus: OnboardingStatusSchema,
	createdAt: z.iso.datetime(),
	userCount: z.number(),
	classCount: z.number(),
});

/** One school with its details, members by role and admins. */
export const SchoolDetailSchema = ManagedSchoolSchema.extend({
	logo: z.string().nullable(),
	address: z.string().nullable(),
	website: z.string().nullable(),
	updatedAt: z.iso.datetime(),
	usersByRole: z.record(UserRoleSchema, z.number()),
	admins: z.array(
		z.object({ id: z.string(), name: z.string(), email: z.string() }),
	),
});

export const SchoolFilterSchema = z.object({
	search: z.string().trim().max(SEARCH_MAX_LENGTH).optional(),
	status: OnboardingStatusSchema.optional(),
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(10),
});

/** Form values; empty strings clear the optional fields. */
export const UpdateSchoolSchema = z.object({
	id: z.string(),
	name: z.string().trim().min(3, "Name must be at least 3 characters").max(120),
	address: z.string().trim().max(300, "Keep it under 300 characters"),
	website: z.union([
		z.literal(""),
		z.url({ protocol: /^https?$/, message: "Enter a full http(s) URL" }),
	]),
	onboardingStatus: OnboardingStatusSchema,
});

/** New school plus its first admin, who gets an invitation email. */
export const CreateSchoolSchema = z.object({
	name: z.string().trim().min(3, "Name must be at least 3 characters").max(120),
	address: z.string().trim().max(300, "Keep it under 300 characters"),
	website: z.union([
		z.literal(""),
		z.url({ protocol: /^https?$/, message: "Enter a full http(s) URL" }),
	]),
	adminName: PersonNameSchema,
	adminEmail: z.email("Enter a valid email address").trim().toLowerCase(),
});

export const CreateSchoolResultSchema = z.object({
	school: z.object({ id: z.string(), name: z.string(), slug: z.string() }),
	adminId: z.string(),
	/** False when the admin's invitation email couldn't be sent. */
	invited: z.boolean(),
});

export const SchoolStatsSchema = z.object({
	total: z.number(),
	pendingOnboarding: z.number(),
	completed: z.number(),
	newLast30Days: z.number(),
});

export type TOnboardingStatus = z.infer<typeof OnboardingStatusSchema>;
export type TManagedSchool = z.infer<typeof ManagedSchoolSchema>;
export type TSchoolDetail = z.infer<typeof SchoolDetailSchema>;
export type TSchoolFilter = z.infer<typeof SchoolFilterSchema>;
export type TCreateSchool = z.infer<typeof CreateSchoolSchema>;
export type TUpdateSchool = z.infer<typeof UpdateSchoolSchema>;
export type TSchoolStats = z.infer<typeof SchoolStatsSchema>;
