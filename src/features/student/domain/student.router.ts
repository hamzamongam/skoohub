import "server-only";
import { implement } from "@orpc/server";
import { SCHOOL_ADMIN_ROLES, STAFF_ROLES } from "@/config/roles";
import { withTeachingScope } from "@/features/teacher/domain/teaching.scope";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { studentContract } from "./student.contract";
import { studentService } from "./student.module";

// Staff read student records (a teacher only their own classes'); only school
// admins change them. School-scoped.
const os = implement(studentContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...STAFF_ROLES))
	.use(requireSchool);
const staff = os.use(withTeachingScope);
const admin = os.use(requireRole(...SCHOOL_ADMIN_ROLES));

export const studentRouter = os.router({
	create: admin.create.handler(({ input, context }) =>
		studentService.create(input, context.schoolId),
	),
	list: staff.list.handler(({ input, context }) =>
		studentService.list(context.schoolId, input, context.scope),
	),
	delete: admin.delete.handler(({ input, context }) =>
		studentService.delete(input.id, context.schoolId),
	),
	get: staff.get.handler(({ input, context }) =>
		studentService.get(input.id, context.schoolId, context.scope),
	),
	update: admin.update.handler(({ input: { id, ...data }, context }) =>
		studentService.update(id, data, context.schoolId),
	),
});
