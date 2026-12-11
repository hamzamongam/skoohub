import { z } from "zod";

/** A subject with how widely it is used. */
export const SubjectSchema = z.object({
	id: z.string(),
	name: z.string(),
	/** Class-subject assignments (a teacher teaching it to a class). */
	classCount: z.number(),
	/** Exams that include it. */
	examCount: z.number(),
});

const SubjectNameSchema = z
	.string()
	.trim()
	.min(2, "Name must be at least 2 characters")
	.max(60, "Keep it under 60 characters");

export const CreateSubjectSchema = z.object({ name: SubjectNameSchema });
export const UpdateSubjectSchema = z.object({
	id: z.string(),
	name: SubjectNameSchema,
});
export const SubjectIdSchema = z.object({ id: z.string() });

export type TSubject = z.infer<typeof SubjectSchema>;
export type TCreateSubject = z.infer<typeof CreateSubjectSchema>;
export type TUpdateSubject = z.infer<typeof UpdateSubjectSchema>;

/** Subjects every new school starts with; it can rename or delete them. */
export const DEFAULT_SUBJECTS = [
	"Mathematics",
	"Science",
	"English",
	"Social Studies",
	"Art",
	"Physical Education",
	"Computer Science",
] as const;
