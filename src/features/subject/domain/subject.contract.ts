import { oc } from "@orpc/contract";
import { z } from "zod";
import { SuccessResponseSchema } from "@/server/orpc/utils";
import {
	CreateSubjectSchema,
	SubjectIdSchema,
	SubjectSchema,
	UpdateSubjectSchema,
} from "./subject.schema";

/** The school's subjects. Staff read them; school admins manage them. */
export const subjectContract = oc.router({
	list: oc.output(SuccessResponseSchema(z.array(SubjectSchema))),
	create: oc
		.input(CreateSubjectSchema)
		.output(SuccessResponseSchema(SubjectSchema)),
	/** Renames a subject (classes and exams keep it). */
	update: oc
		.input(UpdateSubjectSchema)
		.output(SuccessResponseSchema(SubjectSchema)),
	/** Deletes a subject that no class or exam uses. */
	delete: oc.input(SubjectIdSchema).output(SuccessResponseSchema(z.null())),
});
