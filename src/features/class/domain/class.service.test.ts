import { beforeEach, describe, expect, it, vi } from "vitest";
import { BadRequestError, ConflictError, NotFoundError } from "@/server/errors";
import { ClassService } from "./class.service";

vi.mock("server-only", () => ({}));

const klass = (over: Record<string, unknown> = {}) => ({
	id: "c1",
	name: "10-A",
	grade: "10",
	section: "A",
	medium: "English",
	classTeacherId: null,
	capacity: 40,
	isActive: true,
	schoolId: "s1",
	createdAt: new Date(),
	updatedAt: new Date(),
	classTeacher: null,
	_count: { students: 3 },
	...over,
});

const teacher = (over: Record<string, unknown> = {}) => ({
	id: "t1",
	isActive: true,
	user: { name: "Anita Rao" },
	classTeacherOf: null,
	...over,
});

const input = {
	name: "10-A",
	grade: "10",
	section: "A",
	medium: "English" as const,
	isActive: true,
};

describe("ClassService", () => {
	let repo: Record<string, ReturnType<typeof vi.fn>>;
	let service: ClassService;

	beforeEach(() => {
		repo = {
			create: vi.fn().mockResolvedValue(klass()),
			update: vi.fn().mockResolvedValue(klass()),
			delete: vi.fn(),
			findById: vi.fn().mockResolvedValue(klass()),
			listBySchoolId: vi.fn().mockResolvedValue([klass()]),
			findTeacher: vi.fn().mockResolvedValue(teacher()),
			findSubject: vi.fn().mockResolvedValue({ id: "maths", name: "Maths" }),
			listAssignments: vi.fn().mockResolvedValue([]),
			assign: vi.fn(),
			unassign: vi.fn().mockResolvedValue(true),
		};
		service = new ClassService(repo as never);
	});

	describe("class teacher", () => {
		it("stores no class teacher for an empty choice", async () => {
			await service.update("c1", { classTeacherId: "" }, "s1");
			expect(repo.update).toHaveBeenCalledWith("c1", { classTeacherId: null });
			expect(repo.findTeacher).not.toHaveBeenCalled();
		});

		it("refuses a teacher who already has another class", async () => {
			repo.findTeacher.mockResolvedValue(
				teacher({ classTeacherOf: { id: "c9", name: "9-B" } }),
			);
			await expect(
				service.create({ ...input, classTeacherId: "t1" }, "s1"),
			).rejects.toThrow(ConflictError);
			await expect(
				service.create({ ...input, classTeacherId: "t1" }, "s1"),
			).rejects.toThrow("already class teacher of 9-B");
			expect(repo.create).not.toHaveBeenCalled();
		});

		it("allows re-saving a class with its own class teacher", async () => {
			repo.findTeacher.mockResolvedValue(
				teacher({ classTeacherOf: { id: "c1", name: "10-A" } }),
			);
			await service.update("c1", { classTeacherId: "t1" }, "s1");
			expect(repo.update).toHaveBeenCalled();
		});

		it("refuses a deactivated or unknown teacher", async () => {
			repo.findTeacher.mockResolvedValue(teacher({ isActive: false }));
			await expect(
				service.update("c1", { classTeacherId: "t1" }, "s1"),
			).rejects.toThrow(BadRequestError);
			repo.findTeacher.mockResolvedValue(null);
			await expect(
				service.update("c1", { classTeacherId: "t9" }, "s1"),
			).rejects.toThrow(NotFoundError);
		});
	});

	describe("teacher scope", () => {
		const scope = {
			kind: "teacher" as const,
			teacherId: "t1",
			homeroomClassIds: ["c1"],
			subjects: [{ classId: "c2", subjectId: "maths" }],
		};

		it("lists only the teacher's classes and flags attendance", async () => {
			const list = await service.list("s1", scope);
			expect(repo.listBySchoolId).toHaveBeenCalledWith("s1", ["c1", "c2"]);
			expect(list[0].canTakeAttendance).toBe(true);
		});

		it("lists every class for a school admin", async () => {
			await service.list("s1", { kind: "school" });
			expect(repo.listBySchoolId).toHaveBeenCalledWith("s1", null);
		});

		it("hides a class the teacher doesn't teach", async () => {
			repo.findById.mockResolvedValue(klass({ id: "c7" }));
			await expect(service.getById("c7", "s1", scope)).rejects.toThrow(
				NotFoundError,
			);
		});
	});

	describe("subject assignments", () => {
		const assign = { classId: "c1", subjectId: "maths", teacherId: "t1" };

		it("assigns an active teacher of the school", async () => {
			await service.assignSubject(assign, "s1");
			expect(repo.assign).toHaveBeenCalledWith("c1", "maths", "t1");
		});

		it("refuses another school's class, subject or teacher", async () => {
			repo.findById.mockResolvedValue(klass({ schoolId: "other" }));
			await expect(service.assignSubject(assign, "s1")).rejects.toThrow(
				"Class not found",
			);
			repo.findById.mockResolvedValue(klass());
			repo.findSubject.mockResolvedValue(null);
			await expect(service.assignSubject(assign, "s1")).rejects.toThrow(
				"Subject not found",
			);
			repo.findSubject.mockResolvedValue({ id: "maths", name: "Maths" });
			repo.findTeacher.mockResolvedValue(null);
			await expect(service.assignSubject(assign, "s1")).rejects.toThrow(
				"Teacher not found",
			);
			expect(repo.assign).not.toHaveBeenCalled();
		});

		it("refuses a deactivated teacher", async () => {
			repo.findTeacher.mockResolvedValue(teacher({ isActive: false }));
			await expect(service.assignSubject(assign, "s1")).rejects.toThrow(
				BadRequestError,
			);
		});

		it("reports removing a subject that isn't assigned", async () => {
			repo.unassign.mockResolvedValue(false);
			await expect(
				service.unassignSubject({ classId: "c1", subjectId: "x" }, "s1"),
			).rejects.toThrow(NotFoundError);
		});
	});
});
