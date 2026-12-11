import "server-only";
import {
	canTakeAttendance,
	canViewClass,
	type TeachingScope,
	visibleClassIds,
	WHOLE_SCHOOL,
} from "@/features/teacher/domain/teaching.policy";
import { BadRequestError, ConflictError, NotFoundError } from "@/server/errors";
import type { ClassRepository } from "./class.repo";
import type { ClassSchemaInputType, TAssignSubject } from "./class.schema";
import type { ClassDbModel } from "./class.types";

export class ClassService {
	constructor(
		private readonly repo: Pick<
			ClassRepository,
			| "create"
			| "update"
			| "delete"
			| "findById"
			| "listBySchoolId"
			| "findTeacher"
			| "findSubject"
			| "listAssignments"
			| "assign"
			| "unassign"
		>,
	) {}

	async create(data: ClassSchemaInputType, schoolId: string) {
		const classTeacherId = data.classTeacherId || null;
		await this.assertCanBeClassTeacher(classTeacherId, schoolId);

		const result = await this.repo.create({
			name: data.name,
			grade: data.grade,
			section: data.section,
			medium: data.medium,
			classTeacherId,
			capacity: data.capacity ?? null,
			isActive: data.isActive ?? true,
			schoolId,
		});
		return this.format(result, WHOLE_SCHOOL);
	}

	async update(
		id: string,
		data: Partial<ClassSchemaInputType>,
		schoolId: string,
	) {
		// Only classes of the caller's school may be changed
		const current = await this.getOwnedOrThrow(id, schoolId);
		// The form sends "" for "no class teacher"
		const patch =
			"classTeacherId" in data
				? { ...data, classTeacherId: data.classTeacherId || null }
				: data;
		// Only a new class teacher is checked, so a class whose teacher was
		// deactivated can still be edited.
		if (patch.classTeacherId !== current.classTeacherId)
			await this.assertCanBeClassTeacher(patch.classTeacherId, schoolId, id);
		const result = await this.repo.update(id, patch);
		return this.format(result, WHOLE_SCHOOL);
	}

	async delete(id: string, schoolId: string) {
		await this.getOwnedOrThrow(id, schoolId);
		return this.repo.delete(id);
	}

	/** A class the caller may see (a teacher: only their own classes). */
	async getById(id: string, schoolId: string, scope: TeachingScope) {
		const result = await this.getOwnedOrThrow(id, schoolId);
		if (!canViewClass(scope, result.id))
			throw new NotFoundError("Class not found");
		return this.format(result, scope);
	}

	/** The school's classes; a teacher gets only the ones they teach. */
	async list(schoolId: string, scope: TeachingScope) {
		const result = await this.repo.listBySchoolId(
			schoolId,
			visibleClassIds(scope),
		);
		return result.map((data) => this.format(data, scope));
	}

	/** Who teaches what in a class (staff who can see the class). */
	async listAssignments(
		classId: string,
		schoolId: string,
		scope: TeachingScope,
	) {
		await this.getById(classId, schoolId, scope);
		return this.assignments(classId);
	}

	/** Sets the teacher of a subject in a class (school admin). */
	async assignSubject(input: TAssignSubject, schoolId: string) {
		await this.getOwnedOrThrow(input.classId, schoolId);
		if (!(await this.repo.findSubject(input.subjectId, schoolId)))
			throw new NotFoundError("Subject not found");
		const teacher = await this.repo.findTeacher(input.teacherId, schoolId);
		if (!teacher) throw new NotFoundError("Teacher not found");
		if (!teacher.isActive)
			throw new BadRequestError(
				`${teacher.user.name} is deactivated. Reactivate them on the Staff page first.`,
			);
		await this.repo.assign(input.classId, input.subjectId, input.teacherId);
		return this.assignments(input.classId);
	}

	async unassignSubject(
		input: { classId: string; subjectId: string },
		schoolId: string,
	) {
		await this.getOwnedOrThrow(input.classId, schoolId);
		if (!(await this.repo.unassign(input.classId, input.subjectId)))
			throw new NotFoundError("This subject isn't assigned in the class");
		return this.assignments(input.classId);
	}

	private async assignments(classId: string) {
		const rows = await this.repo.listAssignments(classId);
		return rows.map((r) => ({
			subjectId: r.subject.id,
			subjectName: r.subject.name,
			teacherId: r.teacher.id,
			teacherName: r.teacher.user.name,
			teacherActive: r.teacher.isActive,
		}));
	}

	/**
	 * Loads a class and verifies it belongs to the given school.
	 * A class of another school is reported as "not found" so ids are not leaked.
	 */
	private async getOwnedOrThrow(id: string, schoolId: string) {
		const result = await this.repo.findById(id);
		if (!result || result.schoolId !== schoolId) {
			throw new NotFoundError("Class not found");
		}
		return result;
	}

	/**
	 * A class teacher must be an active teacher of this school who isn't
	 * already class teacher of another class (the database allows one).
	 */
	private async assertCanBeClassTeacher(
		teacherId: string | null | undefined,
		schoolId: string,
		classId?: string,
	) {
		if (!teacherId) return;
		const teacher = await this.repo.findTeacher(teacherId, schoolId);
		if (!teacher) throw new NotFoundError("Class teacher not found");
		if (!teacher.isActive)
			throw new BadRequestError(
				`${teacher.user.name} is deactivated. Reactivate them on the Staff page first.`,
			);
		const current = teacher.classTeacherOf;
		if (current && current.id !== classId)
			throw new ConflictError(
				`${teacher.user.name} is already class teacher of ${current.name}. Change that class first.`,
			);
	}

	private format(data: ClassDbModel, scope: TeachingScope) {
		return {
			id: data.id,
			name: data.name,
			grade: data.grade,
			section: data.section,
			medium: data.medium,
			classTeacherId: data.classTeacherId,
			capacity: data.capacity,
			createdAt: data.createdAt,
			updatedAt: data.updatedAt,
			isActive: data.isActive,
			schoolId: data.schoolId,
			totalStudents: data?._count?.students ?? 0,
			classTeacherName: data.classTeacher?.user?.name || "",
			canTakeAttendance: canTakeAttendance(scope, data.id),
		};
	}
}
