import z from "zod";

export const StudentSchema = z.object({
	id: z.string(),
	name: z.string().min(2, "Name must be at least 2 characters"),
	email: z.string().email("Invalid email address"),
	schoolId: z.string().nullable(),
	role: z.string().optional().nullable(),
	isActive: z.boolean().optional().default(true),

	// Personal
	// A new upload (checked again on the server by its bytes) or the existing
	// image's URL: http(s), or an older local "/uploads/..." path. Nothing else,
	// since the value is rendered as an <img> src.
	image: z
		.union([
			z.file().max(5 * 1024 * 1024, "Image must be 5MB or smaller"),
			z.url({ protocol: /^https?$/ }),
			z.string().regex(/^\/uploads\/(?!.*\.\.)[\w./-]+$/, "Invalid image path"),
		])
		.optional()
		.nullable(),
	dob: z.date().optional().nullable(),
	gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional().nullable(),
	bloodGroup: z.string().optional().nullable(),
	address: z.string().optional().nullable(),
	phone: z.string().optional().nullable(),
	fatherName: z.string().optional().nullable(),
	motherName: z.string().optional().nullable(),

	// Guardian
	guardianName: z.string().optional().nullable(),
	guardianPhone: z.string().optional().nullable(),
	// An untouched form input submits "", which should mean "no email", not "invalid email"
	guardianEmail: z
		.union([z.literal("").transform(() => null), z.email()])
		.optional()
		.nullable(),
	guardianRelation: z.string().optional().nullable(),

	// Academic
	admissionNumber: z.string().optional().nullable(),
	rollNumber: z.string().optional().nullable(),
	joiningDate: z.date().optional().nullable(),
	classId: z.string().optional().nullable(),

	createdAt: z.date(),
	updatedAt: z.date(),
});

export const StudentSchemaInput = StudentSchema.omit({
	isActive: true,
	id: true,
	createdAt: true,
	updatedAt: true,
	role: true,
	schoolId: true,
});

export const StudentSchemaUpdateInput = StudentSchemaInput.extend({
	id: z.string(),
});

export const StudentListFilterSchema = z.object({
	search: z.string().optional(),
	classId: z.string().optional(),
	status: z.string().optional(),
});

export const StudentSchemaOutput = StudentSchema.extend({
	// Inputs are strict; stored values from before that check must still list.
	image: z.string().nullable().optional(),
	/** The student profile's id (attendance and invoices refer to it). */
	profileId: z.string(),
	class: z.object({
		id: z.string(),
		name: z.string(),
	}),
});

export type StudentSchemaInputType = z.infer<typeof StudentSchemaInput>;
export type StudentSchemaOutputType = z.infer<typeof StudentSchemaOutput>;
