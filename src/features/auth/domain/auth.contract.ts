import { oc } from "@orpc/contract";
import z from "zod";
import { SuccessResponseSchema } from "@/server/orpc/utils";
import {
	AuthSessionSchema,
	ChangePasswordSchema,
	CreateSchoolProfileSchema,
	loginSchema,
	SignUpSchema,
} from "./auth.schema";

/**
 * Auth contract definitions.
 * Specifies input/output schemas for authentication procedures.
 */
export const authContract = oc.router({
	login: oc.input(loginSchema).output(SuccessResponseSchema(z.any())),
	signUp: oc.input(SignUpSchema).output(SuccessResponseSchema(z.any())),
	createSchoolProfile: oc
		.input(CreateSchoolProfileSchema)
		.output(SuccessResponseSchema(z.any())),
	// Output is validated: only the client-safe session leaves the server.
	me: oc.output(SuccessResponseSchema(AuthSessionSchema)),
	logout: oc.output(SuccessResponseSchema(z.any())),
	changePassword: oc
		.input(ChangePasswordSchema)
		.output(SuccessResponseSchema(z.any())),
	resetPassword: oc
		.input(z.object({ token: z.string(), newPassword: z.string() }))
		.output(SuccessResponseSchema(z.any())),
	verifyEmail: oc
		.input(z.object({ token: z.string().min(1) }))
		.output(SuccessResponseSchema(z.any())),
	forgotPassword: oc
		.input(z.object({ email: z.string().email("Invalid email address") }))
		.output(SuccessResponseSchema(z.any())),
});
