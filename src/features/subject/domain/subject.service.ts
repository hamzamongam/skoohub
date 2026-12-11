import "server-only";
import { BadRequestError, ConflictError, NotFoundError } from "@/server/errors";
import { logger } from "@/server/logger";
import type { SubjectRepository, SubjectRow } from "./subject.repo";
import type { TSubject } from "./subject.schema";

/** A school's subject list. Names are unique per school (any letter case). */
export class SubjectService {
	constructor(
		private repo: Pick<
			SubjectRepository,
			"list" | "findById" | "findByName" | "create" | "update" | "delete"
		>,
	) {}

	async list(schoolId: string): Promise<TSubject[]> {
		return (await this.repo.list(schoolId)).map(toSubject);
	}

	async create(schoolId: string, name: string) {
		await this.assertNameFree(schoolId, name);
		const row = await this.repo.create(schoolId, name);
		logger.info({ schoolId, subjectId: row.id }, "Subject created");
		return toSubject(row);
	}

	async update(schoolId: string, id: string, name: string) {
		await this.getOrThrow(schoolId, id);
		await this.assertNameFree(schoolId, name, id);
		return toSubject(await this.repo.update(id, name));
	}

	/**
	 * Deleting would also delete its class assignments and exam scores
	 * (database cascades), so a subject in use is refused.
	 */
	async delete(schoolId: string, id: string) {
		const subject = await this.getOrThrow(schoolId, id);
		const { classSubjects, examSubjects } = subject._count;
		if (classSubjects || examSubjects)
			throw new BadRequestError(
				`"${subject.name}" is used by ${describeUse(classSubjects, examSubjects)}. Remove it there first.`,
			);
		await this.repo.delete(id);
		logger.info({ schoolId, subjectId: id }, "Subject deleted");
	}

	private async assertNameFree(
		schoolId: string,
		name: string,
		exceptId?: string,
	) {
		if (await this.repo.findByName(schoolId, name, exceptId))
			throw new ConflictError(`A subject called "${name}" already exists`);
	}

	private async getOrThrow(schoolId: string, id: string) {
		// Scoped to the school: another school's subject is "not found".
		const subject = await this.repo.findById(schoolId, id);
		if (!subject) throw new NotFoundError("Subject not found");
		return subject;
	}
}

function describeUse(classes: number, exams: number) {
	const parts = [];
	if (classes)
		parts.push(`${classes} class assignment${classes === 1 ? "" : "s"}`);
	if (exams) parts.push(`${exams} exam${exams === 1 ? "" : "s"}`);
	return parts.join(" and ");
}

function toSubject(row: SubjectRow): TSubject {
	return {
		id: row.id,
		name: row.name,
		classCount: row._count.classSubjects,
		examCount: row._count.examSubjects,
	};
}
