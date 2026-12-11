import { describe, expect, it } from "vitest";
import {
	canEnterMarks,
	canTakeAttendance,
	canViewClass,
	canViewMarks,
	NO_CLASSES,
	type TeachingScope,
	visibleClassIds,
	visibleSubjectIds,
	WHOLE_SCHOOL,
} from "./teaching.policy";

// Class teacher of 10-A; teaches Maths in 10-A and Physics in 9-B.
const anita: TeachingScope = {
	kind: "teacher",
	teacherId: "t1",
	homeroomClassIds: ["10A"],
	subjects: [
		{ classId: "10A", subjectId: "maths" },
		{ classId: "9B", subjectId: "physics" },
	],
};

describe("teaching policy", () => {
	it("gives school admins the whole school", () => {
		expect(visibleClassIds(WHOLE_SCHOOL)).toBeNull();
		expect(canTakeAttendance(WHOLE_SCHOOL, "any")).toBe(true);
		expect(canEnterMarks(WHOLE_SCHOOL, "any", "any")).toBe(true);
		expect(visibleSubjectIds(WHOLE_SCHOOL, "any")).toBeNull();
	});

	it("shows a teacher only their own classes", () => {
		expect(visibleClassIds(anita)?.sort()).toEqual(["10A", "9B"]);
		expect(canViewClass(anita, "9B")).toBe(true);
		expect(canViewClass(anita, "8C")).toBe(false);
		expect(canViewClass(anita, null)).toBe(false);
	});

	it("lets only the class teacher take attendance", () => {
		expect(canTakeAttendance(anita, "10A")).toBe(true);
		// Teaches a subject in 9-B but isn't its class teacher.
		expect(canTakeAttendance(anita, "9B")).toBe(false);
	});

	it("lets only the subject's teacher enter its marks", () => {
		expect(canEnterMarks(anita, "9B", "physics")).toBe(true);
		expect(canEnterMarks(anita, "9B", "maths")).toBe(false);
		// Class teacher of 10-A, but English there is someone else's.
		expect(canEnterMarks(anita, "10A", "english")).toBe(false);
	});

	it("lets the class teacher read every subject's marks in their class", () => {
		expect(canViewMarks(anita, "10A", "english")).toBe(true);
		expect(canViewMarks(anita, "9B", "maths")).toBe(false);
		expect(visibleSubjectIds(anita, "10A")).toBeNull();
		expect(visibleSubjectIds(anita, "9B")).toEqual(["physics"]);
	});

	it("gives a teacher with no assignments nothing", () => {
		expect(visibleClassIds(NO_CLASSES)).toEqual([]);
		expect(canTakeAttendance(NO_CLASSES, "10A")).toBe(false);
		expect(canEnterMarks(NO_CLASSES, "10A", "maths")).toBe(false);
	});
});
