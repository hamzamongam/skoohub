import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

const subjectSelect = {
	id: true,
	name: true,
	_count: { select: { classSubjects: true, examSubjects: true } },
} satisfies Prisma.SubjectSelect;

export type SubjectRow = Prisma.SubjectGetPayload<{
	select: typeof subjectSelect;
}>;

/** Subjects of one school (every query is scoped by schoolId). */
export class SubjectRepository {
	constructor(private readonly prisma: PrismaClient) {}

	list(schoolId: string) {
		return this.prisma.subject.findMany({
			where: { schoolId },
			select: subjectSelect,
			orderBy: { name: "asc" },
		});
	}

	findById(schoolId: string, id: string) {
		return this.prisma.subject.findFirst({
			where: { id, schoolId },
			select: subjectSelect,
		});
	}

	/** Another subject of the school with this name (any letter case). */
	findByName(schoolId: string, name: string, exceptId?: string) {
		return this.prisma.subject.findFirst({
			where: {
				schoolId,
				name: { equals: name, mode: "insensitive" },
				...(exceptId ? { id: { not: exceptId } } : {}),
			},
			select: { id: true },
		});
	}

	create(schoolId: string, name: string) {
		return this.prisma.subject.create({
			data: { schoolId, name },
			select: subjectSelect,
		});
	}

	update(id: string, name: string) {
		return this.prisma.subject.update({
			where: { id },
			data: { name },
			select: subjectSelect,
		});
	}

	async delete(id: string) {
		await this.prisma.subject.delete({ where: { id } });
	}
}
