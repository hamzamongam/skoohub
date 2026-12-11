import z from "zod";
import { UserRoleSchema } from "@/config/roles";

export const loginSchema = z.object({
	email: z.string().email("Invalid email"),
	password: z.string().min(6, "Password must be at least 6 characters long"),
});

export const SignUpSchema = z.object({
	email: z.string().email("Please provide a valid email"),
	// The name appears in emails sent to the entered address: keep it a plain name.
	name: z
		.string()
		.trim()
		.min(2, "Name is required")
		.max(100, "Name is too long")
		.refine(
			(value) => !/[<>]|:\/\/|www\./i.test(value),
			"Name can't contain links or HTML",
		),
	password: z.string().min(8, "Password must be at least 8 characters long"),
});

export const CreateSchoolProfileSchema = z.object({
	schoolName: z.string().min(3, "School name is required"),
	logo: z.string().optional(),
	address: z.string().optional(),
	website: z
		.url({ protocol: /^https?$/, message: "Enter a full http(s) URL" })
		.optional()
		.or(z.literal("")),
});

/** The user fields exposed to the client (never the raw Better Auth session). */
export const SessionUserSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.string(),
	image: z.string().nullable().optional(),
	role: UserRoleSchema,
	/** null until the account creates or joins a school. */
	schoolId: z.string().nullable(),
	onboardingStatus: z.enum(["PENDING", "COMPLETED"]),
});

export const AuthSessionSchema = z.object({ user: SessionUserSchema });

export type TLoginSchema = z.infer<typeof loginSchema>;
export type SignUpInput = z.infer<typeof SignUpSchema>;
export type CreateSchoolProfileInput = z.infer<
	typeof CreateSchoolProfileSchema
>;
export type TSessionUser = z.infer<typeof SessionUserSchema>;
export type AuthSession = z.infer<typeof AuthSessionSchema>;

export const ChangePasswordSchema = z.object({
	currentPassword: z.string().min(1, "Current password is required"),
	newPassword: z.string().min(8, "Password must be at least 8 characters long"),
	revokeOtherSessions: z.boolean().optional(),
});

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
