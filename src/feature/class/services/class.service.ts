import { NotFoundError, UnauthorizedError } from "@/utils/errors";
import { prisma } from "@/db/prisma";
import type {
	ClassSchemaInputType,
} from "../contract/class.schema";
import { ClassRepository } from "../repo/class.repo";
import type { ClassDbModel } from "../types/server.type";

export class ClassService {
	private repo: ClassRepository;

	constructor() {
		this.repo = new ClassRepository();
	}

	async create(data: ClassSchemaInputType, schoolId: string) {
		if (!schoolId) {
			throw new UnauthorizedError("User is not associated with a school");
		}

		const postData = {
			name: data.name ?? null,
			grade: data.grade ?? null,
			section: data.section ?? null,
			medium: data.medium ?? null,
			classTeacherId: data.classTeacherId || null,
			capacity: data.capacity ?? null,
			isActive: data.isActive ?? true,
			schoolId,
		};
		await this.assertTeacherInSchool(postData.classTeacherId, schoolId);

		const result = await this.repo.create(postData);

		const outPutData = this.formatOutputData(result);
		return outPutData;
	}

	async update(
		id: string,
		data: Partial<ClassSchemaInputType>,
		schoolId: string,
	) {
		// Only classes of the caller's school may be changed
		await this.getOwnedOrThrow(id, schoolId);
		await this.assertTeacherInSchool(data.classTeacherId, schoolId);
		const result = await this.repo.update(id, data);
		const outPutData = this.formatOutputData(result);
		return outPutData;
	}

	async delete(id: string, schoolId: string) {
		await this.getOwnedOrThrow(id, schoolId);
		return this.repo.delete(id);
	}

	async getById(id: string, schoolId: string) {
		const result = await this.getOwnedOrThrow(id, schoolId);
		const outPutData = this.formatOutputData(result);
		return outPutData;
	}

	async list(schoolId: string) {
		if (!schoolId) {
			throw new UnauthorizedError("User is not associated with a school");
		}

		const result = await this.repo.listBySchoolId(schoolId);
		const outPutData = result.map((data) => this.formatOutputData(data));
		return outPutData;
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

	/** Rejects a class teacher who is not a teacher of the given school. */
	private async assertTeacherInSchool(
		teacherId: string | null | undefined,
		schoolId: string,
	) {
		if (!teacherId) return;
		const teacher = await prisma.teacher.findFirst({
			where: { id: teacherId, schoolId },
			select: { id: true },
		});
		if (!teacher) {
			throw new NotFoundError("Class teacher not found");
		}
	}

	private formatOutputData(data: ClassDbModel) {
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
		};
	}
}
