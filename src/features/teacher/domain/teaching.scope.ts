import "server-only";
import { os } from "@orpc/server";
import { hasRole, SCHOOL_ADMIN_ROLES, type TUserRole } from "@/config/roles";
import { prisma } from "@/db";
import {
	NO_CLASSES,
	type TeachingScope,
	WHOLE_SCHOOL,
} from "./teaching.policy";

/** Loads what the caller may work on (see teaching.policy.ts). */
export async function loadTeachingScope(
	user: { id: string; role: TUserRole },
	schoolId: string,
): Promise<TeachingScope> {
	if (hasRole(user.role, SCHOOL_ADMIN_ROLES)) return WHOLE_SCHOOL;
	const teacher = await prisma.teacher.findFirst({
		where: { userId: user.id, schoolId, isActive: true },
		select: {
			id: true,
			classTeacherOf: { select: { id: true } },
			classSubjects: { select: { classId: true, subjectId: true } },
		},
	});
	if (!teacher) return NO_CLASSES;
	return {
		kind: "teacher",
		teacherId: teacher.id,
		homeroomClassIds: teacher.classTeacherOf ? [teacher.classTeacherOf.id] : [],
		subjects: teacher.classSubjects,
	};
}

/**
 * Adds `scope` to the context. Use after requiredAuthMiddleware and
 * requireSchool:  .use(requireSchool).use(withTeachingScope)
 */
export const withTeachingScope = os
	.$context<{ user: { id: string; role: TUserRole }; schoolId: string }>()
	.middleware(async ({ context, next }) =>
		next({
			context: {
				scope: await loadTeachingScope(context.user, context.schoolId),
			},
		}),
	);
