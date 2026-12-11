/**
 * What a signed-in staff member may work on, and the rules that use it.
 * Pure functions: no I/O, so they're unit-tested directly.
 *
 * - School admins work on the whole school.
 * - A teacher sees the classes they're class teacher of, or teach a subject
 *   in. Only the class teacher takes attendance; only the teacher assigned a
 *   subject in a class enters its marks.
 */
export type TeachingScope =
	| { kind: "school" }
	| {
			kind: "teacher";
			teacherId: string | null;
			/** Classes this teacher is class teacher of (at most one today). */
			homeroomClassIds: string[];
			/** Subject assignments: (class, subject) pairs. */
			subjects: { classId: string; subjectId: string }[];
	  };

export const WHOLE_SCHOOL: TeachingScope = { kind: "school" };

/** A teacher with no assignments yet (or an inactive/missing record). */
export const NO_CLASSES: TeachingScope = {
	kind: "teacher",
	teacherId: null,
	homeroomClassIds: [],
	subjects: [],
};

/** Class ids the caller may see, or null for every class of the school. */
export function visibleClassIds(scope: TeachingScope): string[] | null {
	if (scope.kind === "school") return null;
	return [
		...new Set([
			...scope.homeroomClassIds,
			...scope.subjects.map((s) => s.classId),
		]),
	];
}

export function canViewClass(scope: TeachingScope, classId: string | null) {
	if (scope.kind === "school") return true;
	return classId !== null && (visibleClassIds(scope) ?? []).includes(classId);
}

/** Attendance is taken by the class teacher (or a school admin). */
export function canTakeAttendance(scope: TeachingScope, classId: string) {
	return scope.kind === "school" || scope.homeroomClassIds.includes(classId);
}

/** Marks are entered by the subject's teacher in that class (or an admin). */
export function canEnterMarks(
	scope: TeachingScope,
	classId: string,
	subjectId: string,
) {
	return (
		scope.kind === "school" ||
		scope.subjects.some(
			(s) => s.classId === classId && s.subjectId === subjectId,
		)
	);
}

/**
 * Reading a subject's marks: its teacher, plus the class teacher (who
 * follows the whole class's results).
 */
export function canViewMarks(
	scope: TeachingScope,
	classId: string,
	subjectId: string,
) {
	return (
		canEnterMarks(scope, classId, subjectId) ||
		(scope.kind === "teacher" && scope.homeroomClassIds.includes(classId))
	);
}

/**
 * Subject ids the caller may see in a class (null = all). The class teacher
 * sees every subject of their class; a subject teacher only their own.
 */
export function visibleSubjectIds(
	scope: TeachingScope,
	classId: string,
): string[] | null {
	if (scope.kind === "school" || scope.homeroomClassIds.includes(classId))
		return null;
	return scope.subjects
		.filter((s) => s.classId === classId)
		.map((s) => s.subjectId);
}
