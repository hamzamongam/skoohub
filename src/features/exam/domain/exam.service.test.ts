import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TeachingScope } from "@/features/teacher/domain/teaching.policy";
import type { PrismaClient } from "@/generated/prisma/client";
import {
	BadRequestError,
	ForbiddenError,
	NotFoundError,
} from "@/server/errors";
import { ExamRepository } from "./exam.repo";
import { ExamService } from "./exam.service";

describe("ExamService", () => {
	let service: ExamService;
	let repo: ExamRepository;

	beforeEach(() => {
		repo = new ExamRepository({} as unknown as PrismaClient);
		service = new ExamService(repo);
		vi.clearAllMocks();
		// Ownership checks pass by default; the cross-school tests below override them.
		vi.spyOn(repo, "classBelongsToSchool").mockResolvedValue(true);
		vi.spyOn(repo, "subjectsBelongToSchool").mockResolvedValue(true);
		vi.spyOn(repo, "termBelongsToAcademicYear").mockResolvedValue(true);
		vi.spyOn(repo, "studentsInClass").mockResolvedValue(true);
		vi.spyOn(repo, "findStudentInSchool").mockResolvedValue({
			classId: "class-1",
		});
		vi.spyOn(repo, "findAcademicYearById").mockResolvedValue({
			id: "ay-1",
			schoolId: "school-1",
		} as any);
	});

	describe("createExam", () => {
		it("should create an exam successfully", async () => {
			const schoolId = "school-1";
			const input = {
				name: "Term 1 Midterm",
				academicYearId: "ay-1",
				termId: "term-1",
			};

			const mockExam = {
				id: "exam-1",
				name: input.name,
				schoolId,
				academicYearId: input.academicYearId,
				termId: input.termId,
				createdAt: new Date(),
				updatedAt: new Date(),
			};

			const mockCreateExam = vi
				.spyOn(repo, "createExam")
				.mockResolvedValue(mockExam as any);

			const result = await service.createExam(schoolId, input);

			expect(mockCreateExam).toHaveBeenCalledWith({
				name: input.name,
				schoolId,
				academicYearId: input.academicYearId,
				termId: input.termId,
			});
			expect(result).toEqual(mockExam);
		});

		it("rejects another school's academic year", async () => {
			vi.spyOn(repo, "findAcademicYearById").mockResolvedValue({
				id: "ay-b",
				schoolId: "school-2",
			} as any);
			const create = vi.spyOn(repo, "createExam");

			await expect(
				service.createExam("school-1", { name: "X", academicYearId: "ay-b" }),
			).rejects.toThrow(NotFoundError);
			expect(create).not.toHaveBeenCalled();
		});

		it("rejects a term from a different academic year", async () => {
			vi.spyOn(repo, "termBelongsToAcademicYear").mockResolvedValue(false);
			const create = vi.spyOn(repo, "createExam");

			await expect(
				service.createExam("school-1", {
					name: "X",
					academicYearId: "ay-1",
					termId: "term-other",
				}),
			).rejects.toThrow(NotFoundError);
			expect(create).not.toHaveBeenCalled();
		});
	});

	describe("configureSubjects", () => {
		it("should configure exam subjects successfully", async () => {
			const schoolId = "school-1";
			const input = {
				examId: "exam-1",
				classId: "class-1",
				subjects: [
					{
						subjectId: "sub-1",
						maxMarks: 100,
						passingMarks: 35,
						examDate: "2026-06-15",
					},
				],
			};

			vi.spyOn(repo, "findExamById").mockResolvedValue({
				id: "exam-1",
				schoolId,
			} as any);

			vi.spyOn(repo, "configureExamSubjects").mockResolvedValue([] as any);

			const mockConfiguredSubjects = [
				{
					id: "es-1",
					examId: "exam-1",
					classId: "class-1",
					subjectId: "sub-1",
					subject: { name: "Mathematics" },
					maxMarks: 100,
					passingMarks: 35,
					examDate: new Date("2026-06-15T00:00:00.000Z"),
				},
			];

			vi.spyOn(repo, "findExamSubjects").mockResolvedValue(
				mockConfiguredSubjects as any,
			);

			const result = await service.configureSubjects(schoolId, input);

			expect(repo.configureExamSubjects).toHaveBeenCalledWith(
				"exam-1",
				"class-1",
				[
					{
						subjectId: "sub-1",
						maxMarks: 100,
						passingMarks: 35,
						examDate: new Date("2026-06-15T00:00:00.000Z"),
					},
				],
			);

			expect(result).toEqual([
				{
					id: "es-1",
					examId: "exam-1",
					classId: "class-1",
					subjectId: "sub-1",
					subjectName: "Mathematics",
					maxMarks: 100,
					passingMarks: 35,
					examDate: new Date("2026-06-15T00:00:00.000Z"),
					canEnterMarks: true,
				},
			]);
		});

		it("should throw BadRequestError if passing marks exceed maximum marks", async () => {
			const schoolId = "school-1";
			const input = {
				examId: "exam-1",
				classId: "class-1",
				subjects: [
					{
						subjectId: "sub-1",
						maxMarks: 50,
						passingMarks: 60,
						examDate: "2026-06-15",
					},
				],
			};

			vi.spyOn(repo, "findExamById").mockResolvedValue({
				id: "exam-1",
				schoolId,
			} as any);

			await expect(service.configureSubjects(schoolId, input)).rejects.toThrow(
				BadRequestError,
			);
		});
	});

	describe("configureSubjects across schools", () => {
		const input = {
			examId: "exam-1",
			classId: "class-b",
			subjects: [{ subjectId: "sub-1", maxMarks: 100, passingMarks: 35 }],
		};

		beforeEach(() => {
			vi.spyOn(repo, "findExamById").mockResolvedValue({
				id: "exam-1",
				schoolId: "school-1",
			} as any);
		});

		it("rejects another school's class", async () => {
			vi.spyOn(repo, "classBelongsToSchool").mockResolvedValue(false);
			const configure = vi.spyOn(repo, "configureExamSubjects");

			await expect(
				service.configureSubjects("school-1", input as any),
			).rejects.toThrow(NotFoundError);
			expect(configure).not.toHaveBeenCalled();
		});

		it("rejects another school's subject", async () => {
			vi.spyOn(repo, "subjectsBelongToSchool").mockResolvedValue(false);
			const configure = vi.spyOn(repo, "configureExamSubjects");

			await expect(
				service.configureSubjects("school-1", input as any),
			).rejects.toThrow(NotFoundError);
			expect(configure).not.toHaveBeenCalled();
		});
	});

	describe("recordScores", () => {
		it("should record scores successfully", async () => {
			const schoolId = "school-1";
			const input = {
				examSubjectId: "es-1",
				scores: [
					{ studentId: "student-1", marksObtained: 85, remarks: "Excellent" },
				],
			};

			vi.spyOn(repo, "findExamSubjectById").mockResolvedValue({
				id: "es-1",
				maxMarks: 100,
				exam: { schoolId },
			} as any);

			const mockRecordScores = vi
				.spyOn(repo, "recordScores")
				.mockResolvedValue([] as any);

			const result = await service.recordScores(schoolId, input);

			expect(mockRecordScores).toHaveBeenCalledWith("es-1", [
				{ studentId: "student-1", marksObtained: 85, remarks: "Excellent" },
			]);
			expect(result.success).toBe(true);
		});

		it("should throw BadRequestError if marks obtained exceed max marks", async () => {
			const schoolId = "school-1";
			const input = {
				examSubjectId: "es-1",
				scores: [{ studentId: "student-1", marksObtained: 105, remarks: "" }],
			};

			vi.spyOn(repo, "findExamSubjectById").mockResolvedValue({
				id: "es-1",
				maxMarks: 100,
				exam: { schoolId },
			} as any);

			await expect(service.recordScores(schoolId, input)).rejects.toThrow(
				BadRequestError,
			);
		});
	});

	describe("recordScores enrollment", () => {
		it("rejects scores for students outside the exam's class", async () => {
			vi.spyOn(repo, "findExamSubjectById").mockResolvedValue({
				id: "es-1",
				classId: "class-1",
				maxMarks: 100,
				exam: { schoolId: "school-1" },
			} as any);
			const inClass = vi
				.spyOn(repo, "studentsInClass")
				.mockResolvedValue(false);
			const record = vi.spyOn(repo, "recordScores");

			await expect(
				service.recordScores("school-1", {
					examSubjectId: "es-1",
					scores: [{ studentId: "student-b", marksObtained: 50 }],
				} as any),
			).rejects.toThrow(BadRequestError);
			expect(inClass).toHaveBeenCalledWith(["student-b"], "class-1");
			expect(record).not.toHaveBeenCalled();
		});
	});

	describe("getStudentReportCard", () => {
		it("rejects a student from another school", async () => {
			vi.spyOn(repo, "findStudentInSchool").mockResolvedValue(null);
			const scores = vi.spyOn(repo, "findStudentScoresInAcademicYear");

			await expect(
				service.getStudentReportCard("school-1", {
					studentId: "student-b",
					academicYearId: "ay-1",
				}),
			).rejects.toThrow(NotFoundError);
			expect(scores).not.toHaveBeenCalled();
		});

		it("should generate report card with GPA points correctly", async () => {
			const schoolId = "school-1";
			const input = {
				studentId: "student-1",
				academicYearId: "ay-1",
			};

			vi.spyOn(repo, "findAcademicYearById").mockResolvedValue({
				id: "ay-1",
				name: "2026-2027",
				gradingSystem: "GPA",
				schoolId,
			} as any);

			const mockScores = [
				{
					id: "score-1",
					marksObtained: 95,
					examSubject: {
						maxMarks: 100,
						passingMarks: 35,
						exam: { name: "Midterm" },
						subject: { name: "Maths" },
					},
					student: {
						id: "student-1",
						rollNumber: "12",
						user: { name: "Charlie" },
						class: { grade: "10", section: "A" },
					},
				},
				{
					id: "score-2",
					marksObtained: 75,
					examSubject: {
						maxMarks: 100,
						passingMarks: 35,
						exam: { name: "Midterm" },
						subject: { name: "Science" },
					},
					student: {
						id: "student-1",
						rollNumber: "12",
						user: { name: "Charlie" },
						class: { grade: "10", section: "A" },
					},
				},
			];

			vi.spyOn(repo, "findStudentScoresInAcademicYear").mockResolvedValue(
				mockScores as any,
			);

			const result = await service.getStudentReportCard(schoolId, input);

			expect(result.studentName).toBe("Charlie");
			expect(result.className).toBe("10-A");
			expect(result.totalMaxMarks).toBe(200);
			expect(result.totalMarksObtained).toBe(170);
			// Overall percentage: (170 / 200) * 100 = 85%
			expect(result.overallPercentage).toBe(85);
			// GPAs: 95% -> 4.0, 75% -> 3.0. Avg GPA: (4 + 3) / 2 = 3.5
			expect(result.gpa).toBe(3.5);
			expect(result.subjects).toHaveLength(2);
			expect(result.subjects[0].letterGrade).toBe("A+");
			expect(result.subjects[1].letterGrade).toBe("B");
		});
	});

	describe("getStudentReportCard for a subject teacher", () => {
		const score = (subjectId: string, subjectName: string, marks: number) => ({
			id: `score-${subjectId}`,
			marksObtained: marks,
			examSubject: {
				classId: "class-1",
				subjectId,
				maxMarks: 100,
				passingMarks: 35,
				exam: { name: "Midterm" },
				subject: { name: subjectName },
			},
			student: {
				id: "student-1",
				rollNumber: "12",
				user: { name: "Charlie" },
				class: { grade: "10", section: "A" },
			},
		});
		const artTeacher: TeachingScope = {
			kind: "teacher",
			teacherId: "t-art",
			homeroomClassIds: [],
			subjects: [{ classId: "class-1", subjectId: "art" }],
		};

		beforeEach(() => {
			vi.spyOn(repo, "findAcademicYearById").mockResolvedValue({
				id: "ay-1",
				name: "2026-2027",
				gradingSystem: "PERCENTAGE",
				schoolId: "school-1",
			} as any);
			vi.spyOn(repo, "findStudentInSchool").mockResolvedValue({
				classId: "class-1",
			} as any);
			vi.spyOn(repo, "findStudentScoresInAcademicYear").mockResolvedValue([
				score("maths", "Maths", 90),
				score("art", "Art", 70),
			] as any);
		});

		it("shows only the subjects that teacher teaches", async () => {
			const result = await service.getStudentReportCard(
				"school-1",
				{ studentId: "student-1", academicYearId: "ay-1" },
				artTeacher,
			);
			expect(result.subjects.map((s) => s.subjectName)).toEqual(["Art"]);
			expect(result.totalMarksObtained).toBe(70);
		});

		it("shows every subject to the class teacher", async () => {
			const result = await service.getStudentReportCard(
				"school-1",
				{ studentId: "student-1", academicYearId: "ay-1" },
				{ ...artTeacher, homeroomClassIds: ["class-1"] },
			);
			expect(result.subjects).toHaveLength(2);
		});
	});

	describe("listAcademicYears", () => {
		it("should list academic years successfully", async () => {
			const schoolId = "school-1";
			const mockAYs = [{ id: "ay-1", name: "2026-2027", schoolId }];

			const mockFindAcademicYears = vi
				.spyOn(repo, "findAcademicYearsBySchool")
				.mockResolvedValue(mockAYs as any);

			const result = await service.listAcademicYears(schoolId);

			expect(mockFindAcademicYears).toHaveBeenCalledWith(schoolId);
			expect(result).toEqual(mockAYs);
		});
	});

	describe("listSubjects", () => {
		it("should list/seed subjects successfully", async () => {
			const schoolId = "school-1";
			const mockSubjects = [{ id: "s-1", name: "Mathematics" }];

			const mockFindOrCreate = vi
				.spyOn(repo, "findSubjects")
				.mockResolvedValue(mockSubjects as any);

			const result = await service.listSubjects(schoolId);

			// Must be scoped to the caller's school
			expect(mockFindOrCreate).toHaveBeenCalledWith(schoolId);
			expect(result).toEqual(mockSubjects);
		});
	});

	describe("teacher access", () => {
		// Class teacher of class-1; teaches Physics in class-2.
		const scope = {
			kind: "teacher" as const,
			teacherId: "t1",
			homeroomClassIds: ["class-1"],
			subjects: [{ classId: "class-2", subjectId: "physics" }],
		};
		const examSubject = (classId: string, subjectId: string) =>
			({
				id: "es-1",
				classId,
				subjectId,
				maxMarks: 100,
				exam: { schoolId: "school-1" },
			}) as any;
		const input = {
			examSubjectId: "es-1",
			scores: [{ studentId: "student-1", marksObtained: 50 }],
		};

		it("lets the subject's teacher enter marks", async () => {
			vi.spyOn(repo, "findExamSubjectById").mockResolvedValue(
				examSubject("class-2", "physics"),
			);
			vi.spyOn(repo, "recordScores").mockResolvedValue([] as any);
			const result = await service.recordScores("school-1", input, scope);
			expect(result.success).toBe(true);
		});

		it("refuses marks for someone else's subject, even as class teacher", async () => {
			const spy = vi.spyOn(repo, "recordScores");
			vi.spyOn(repo, "findExamSubjectById").mockResolvedValue(
				examSubject("class-1", "english"),
			);
			await expect(
				service.recordScores("school-1", input, scope),
			).rejects.toThrow(ForbiddenError);
			expect(spy).not.toHaveBeenCalled();
		});

		it("lets the class teacher read, but not others", async () => {
			vi.spyOn(repo, "findScoresByExamSubject").mockResolvedValue([]);
			vi.spyOn(repo, "findExamSubjectById").mockResolvedValue(
				examSubject("class-1", "english"),
			);
			await expect(
				service.getScores("school-1", { examSubjectId: "es-1" }, scope),
			).resolves.toEqual([]);
			vi.spyOn(repo, "findExamSubjectById").mockResolvedValue(
				examSubject("class-2", "maths"),
			);
			await expect(
				service.getScores("school-1", { examSubjectId: "es-1" }, scope),
			).rejects.toThrow(NotFoundError);
		});

		it("lists only the teacher's own subjects in a class", async () => {
			vi.spyOn(repo, "findExamById").mockResolvedValue({
				schoolId: "school-1",
			} as any);
			const row = (subjectId: string) => ({
				id: subjectId,
				examId: "e1",
				classId: "class-2",
				subjectId,
				subject: { name: subjectId },
				maxMarks: 100,
				passingMarks: 35,
				examDate: null,
			});
			vi.spyOn(repo, "findExamSubjects").mockResolvedValue([
				row("physics"),
				row("maths"),
			] as any);
			const list = await service.getSubjects(
				"school-1",
				{ examId: "e1", classId: "class-2" },
				scope,
			);
			expect(list.map((s) => s.subjectId)).toEqual(["physics"]);
			expect(
				await service.getSubjects(
					"school-1",
					{ examId: "e1", classId: "class-9" },
					scope,
				),
			).toEqual([]);
		});
	});
});
