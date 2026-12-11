import { z } from "zod";

export const ClassSchemaInput = z.object({
	name: z.string().min(1, "Name is required"), // e.g., "XA" or "10-A"
	grade: z.string().min(1, "Grade is required"), // e.g., "10"
	section: z.string().min(1, "Section is required"),
	// e.g., "A"
	medium: z.enum([
		"English",
		"Malayalam",
		"Tamil",
		"Hindi",
		"Urdu",
		"Arabic",
		"Other",
	]),
	classTeacherId: z.string().nullable().optional(),
	capacity: z
		.number()
		.min(1, "Capacity must be at least 1")
		.nullable()
		.optional(),
	isActive: z.boolean().default(true),
});

export const ClassSchemaOutput = ClassSchemaInput.extend({
	totalStudents: z.number(),
	id: z.string(),
	classTeacherName: z.string(),
	schoolId: z.string(),
	createdAt: z.date(),
	updatedAt: z.date(),
	capacity: z.number().nullable(),
	isActive: z.boolean().nullable(),
	/** Whether the caller may take this class's attendance. */
	canTakeAttendance: z.boolean(),
});

/** A subject taught in a class, and by whom. */
export const ClassAssignmentSchema = z.object({
	subjectId: z.string(),
	subjectName: z.string(),
	teacherId: z.string(),
	teacherName: z.string(),
	teacherActive: z.boolean(),
});

export const AssignSubjectSchema = z.object({
	classId: z.string().min(1),
	subjectId: z.string().min(1, "Choose a subject"),
	teacherId: z.string().min(1, "Choose a teacher"),
});

export const UnassignSubjectSchema = AssignSubjectSchema.pick({
	classId: true,
	subjectId: true,
});

export type TClassAssignment = z.infer<typeof ClassAssignmentSchema>;
export type TAssignSubject = z.infer<typeof AssignSubjectSchema>;

export type ClassSchemaInputType = z.infer<typeof ClassSchemaInput>;
export type ClassSchemaOutputType = z.infer<typeof ClassSchemaOutput>;
