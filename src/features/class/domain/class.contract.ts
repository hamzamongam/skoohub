import { oc } from "@orpc/contract";
import { z } from "zod";
import { SuccessResponseSchema } from "@/server/orpc/utils";
import {
	AssignSubjectSchema,
	ClassAssignmentSchema,
	ClassSchemaInput,
	ClassSchemaOutput,
	UnassignSubjectSchema,
} from "./class.schema";

export const classContract = oc.router({
	create: oc
		.input(ClassSchemaInput)
		.output(SuccessResponseSchema(ClassSchemaOutput)),
	update: oc
		.input(ClassSchemaInput.partial().extend({ id: z.string() }))
		.output(SuccessResponseSchema(ClassSchemaOutput)),
	delete: oc
		.input(z.object({ id: z.string() }))
		.output(SuccessResponseSchema(z.any())),
	list: oc.output(SuccessResponseSchema(z.array(ClassSchemaOutput))),
	get: oc
		.input(z.object({ id: z.string() }))
		.output(SuccessResponseSchema(ClassSchemaOutput.nullable())),
	/** Subjects taught in a class and their teachers. */
	listAssignments: oc
		.input(z.object({ classId: z.string() }))
		.output(SuccessResponseSchema(z.array(ClassAssignmentSchema))),
	/** Sets who teaches a subject in a class (replaces the previous teacher). */
	assignSubject: oc
		.input(AssignSubjectSchema)
		.output(SuccessResponseSchema(z.array(ClassAssignmentSchema))),
	unassignSubject: oc
		.input(UnassignSubjectSchema)
		.output(SuccessResponseSchema(z.array(ClassAssignmentSchema))),
});
