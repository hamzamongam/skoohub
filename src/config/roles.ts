import { z } from "zod";
// Role values come from prisma/schema.prisma (enums.ts is safe in client code).
import { UserRole } from "@/generated/prisma/enums";

export const UserRoleSchema = z.enum(UserRole);
export type TUserRole = z.infer<typeof UserRoleSchema>;

export const ROLES = [
	UserRole.user,
	UserRole.student,
	UserRole.teacher,
	UserRole.schoolAdmin,
	UserRole.superAdmin,
] as const;

/** Manage the school: classes, students, billing, exams setup, onboarding. */
export const SCHOOL_ADMIN_ROLES: TUserRole[] = ["schoolAdmin"];

/** School staff: read classes and students, attendance, exam scores. */
export const STAFF_ROLES: TUserRole[] = ["schoolAdmin", "teacher"];

/** Roles that belong to a school (need user.schoolId). */
export const SCHOOL_ROLES: TUserRole[] = ["schoolAdmin", "teacher", "student"];

/** Everyone except platform operators: school members and new accounts. */
export const NON_PLATFORM_ROLES: TUserRole[] = [
	"user",
	"student",
	"teacher",
	"schoolAdmin",
];

/** Platform operators (no school of their own). */
export const PLATFORM_ROLES: TUserRole[] = ["superAdmin"];

export const ROLE_LABELS: Record<TUserRole, string> = {
	user: "User",
	student: "Student",
	teacher: "Teacher",
	schoolAdmin: "School admin",
	superAdmin: "Super admin",
};

/** Normalizes a role from the session; unknown or missing values become "user". */
export function toRole(role: unknown): TUserRole {
	const parsed = UserRoleSchema.safeParse(role);
	return parsed.success ? parsed.data : "user";
}

/** True when `role` is one of `allowed`. */
export function hasRole(role: unknown, allowed: readonly TUserRole[]) {
	return allowed.includes(toRole(role));
}
