import { z } from "zod";
import { PersonNameSchema } from "@/features/user/domain/user.schema";

/** A teacher on the Staff page (also used to pick class teachers). */
export const TeacherSchema = z.object({
	id: z.string(),
	isActive: z.boolean(),
	user: z.object({
		id: z.string(),
		name: z.string(),
		email: z.string(),
		image: z.string().nullable(),
		/** False until they accept the invitation and set a password. */
		emailVerified: z.boolean(),
	}),
	/** The class they are class teacher of, if any. */
	classTeacherOf: z.object({ id: z.string(), name: z.string() }).nullable(),
	/** Class-subject assignments. */
	subjectCount: z.number(),
});

export const CreateTeacherSchema = z.object({
	name: PersonNameSchema,
	email: z.email("Enter a valid email address").trim().toLowerCase(),
});

export const TeacherIdSchema = z.object({ id: z.string() });

export const SetTeacherActiveSchema = z.object({
	id: z.string(),
	isActive: z.boolean(),
});

/** Renaming a teacher (school admin). */
export const RenameTeacherSchema = z.object({
	id: z.string(),
	name: PersonNameSchema,
});

/** New password set by the school admin (Better Auth's 8-128 rule). */
export const SetTeacherPasswordSchema = z.object({
	id: z.string(),
	password: z
		.string()
		.min(8, "Use at least 8 characters")
		.max(128, "Use at most 128 characters"),
});

export const CreateTeacherResultSchema = z.object({
	teacher: TeacherSchema,
	/** False when the invitation email couldn't be sent (resend it later). */
	invited: z.boolean(),
});

export type TTeacher = z.infer<typeof TeacherSchema>;
export type TRenameTeacher = z.infer<typeof RenameTeacherSchema>;
export type TSetTeacherPassword = z.infer<typeof SetTeacherPasswordSchema>;
export type TCreateTeacher = z.infer<typeof CreateTeacherSchema>;
