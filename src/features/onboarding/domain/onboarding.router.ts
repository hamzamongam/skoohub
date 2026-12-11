import "server-only";
import { implement } from "@orpc/server";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { onboardingContract } from "./onboarding.contract";
import { onboardingService } from "./onboarding.module";

/**
 * School setup after registration: academic structure, classes, staff
 * invitations. School admins only, scoped to their school.
 */
const os = implement(onboardingContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...SCHOOL_ADMIN_ROLES))
	.use(requireSchool);

export const onboardingRouter = os.router({
	/** Configures the academic year, terms, and grading system. */
	setupAcademicStructure: os.setupAcademicStructure.handler(
		({ input, context }) =>
			onboardingService.setupAcademicStructure(context.schoolId, input),
	),
	/** Defines grade levels and their sections. */
	setupClasses: os.setupClasses.handler(({ input, context }) =>
		onboardingService.setupClasses(context.schoolId, input),
	),
	/** Creates and invites teachers, then marks onboarding as completed. */
	inviteStaff: os.inviteStaff.handler(({ input, context }) =>
		onboardingService.inviteStaff(context.schoolId, input.emails),
	),
});
