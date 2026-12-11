import { oc } from "@orpc/contract";
import { z } from "zod";
import { SuccessResponseSchema } from "@/server/orpc/utils";
import {
	CreateTeacherResultSchema,
	CreateTeacherSchema,
	RenameTeacherSchema,
	SetTeacherActiveSchema,
	SetTeacherPasswordSchema,
	TeacherIdSchema,
	TeacherSchema,
} from "./teacher.schema";

/** The school's teachers. Staff read the list; school admins manage it. */
export const teacherContract = oc.router({
	list: oc.output(SuccessResponseSchema(z.array(TeacherSchema))),
	/** Creates a teacher account and emails them an invitation. */
	create: oc
		.input(CreateTeacherSchema)
		.output(SuccessResponseSchema(CreateTeacherResultSchema)),
	/**
	 * Emails a link to set a password: the invitation again before they've
	 * accepted it, a password reset link after.
	 */
	sendPasswordLink: oc
		.input(TeacherIdSchema)
		.output(SuccessResponseSchema(z.null())),
	/** Corrects a teacher's name (e.g. one derived from their email). */
	rename: oc
		.input(RenameTeacherSchema)
		.output(SuccessResponseSchema(TeacherSchema)),
	/** Sets a new password and signs the teacher out everywhere. */
	setPassword: oc
		.input(SetTeacherPasswordSchema)
		.output(SuccessResponseSchema(TeacherSchema)),
	/** Deactivating blocks sign-in and signs them out; reactivating restores it. */
	setActive: oc
		.input(SetTeacherActiveSchema)
		.output(SuccessResponseSchema(TeacherSchema)),
});
