import "server-only";
import {
	BadRequestError,
	ConflictError,
	EmailNotSentError,
	NotFoundError,
} from "@/server/errors";
import { logger } from "@/server/logger";
import type { TeacherAccounts } from "./teacher.accounts";
import type { TeacherRepository, TeacherRow } from "./teacher.repo";
import type { TCreateTeacher, TTeacher } from "./teacher.schema";

/** A school's teachers: invite, list, resend, deactivate. */
export class TeacherService {
	constructor(
		private repo: Pick<
			TeacherRepository,
			| "list"
			| "findById"
			| "create"
			| "emailExists"
			| "deleteUser"
			| "setActive"
			| "afterPasswordSet"
			| "rename"
		>,
		private accounts: TeacherAccounts,
	) {}

	async list(schoolId: string): Promise<TTeacher[]> {
		return (await this.repo.list(schoolId)).map(toTeacher);
	}

	/**
	 * Creates the teacher's account and record, then emails an invitation.
	 * `invited` is false if that email failed (resend it from the Staff page).
	 */
	async create(schoolId: string, input: TCreateTeacher) {
		if (await this.repo.emailExists(input.email))
			throw new ConflictError("An account with this email already exists");

		const { id: userId } = await this.accounts.create({ ...input, schoolId });
		let row: TeacherRow;
		try {
			row = await this.repo.create(schoolId, userId);
		} catch (err) {
			// Don't leave an account without its teacher record.
			await this.repo.deleteUser(userId);
			throw err;
		}
		logger.info({ schoolId, teacherId: row.id }, "Teacher added");
		const invited = await this.invite(userId, row.id);
		return { teacher: toTeacher(row), invited };
	}

	/**
	 * Emails a link to set a password. Before the teacher has accepted, the
	 * email is the invitation; after, a password reset (see server/auth).
	 * Returns which one was sent.
	 */
	async sendPasswordLink(schoolId: string, id: string) {
		const teacher = await this.getOrThrow(schoolId, id);
		if (!teacher.isActive)
			throw new BadRequestError("Reactivate this teacher first");
		if (!(await this.invite(teacher.user.id, id)))
			throw new EmailNotSentError();
		return teacher.user.emailVerified ? "reset" : "invitation";
	}

	/** Corrects a teacher's name. */
	async rename(schoolId: string, id: string, name: string) {
		const teacher = await this.getOrThrow(schoolId, id);
		await this.repo.rename(teacher.user.id, name);
		return toTeacher(await this.getOrThrow(schoolId, id));
	}

	/**
	 * Sets a password chosen by the school admin, e.g. for a teacher who
	 * can't reach their email. They're signed out everywhere and can sign
	 * in with it at once (the account counts as set up).
	 */
	async setPassword(schoolId: string, id: string, password: string) {
		const teacher = await this.getOrThrow(schoolId, id);
		if (!teacher.isActive)
			throw new BadRequestError("Reactivate this teacher first");
		await this.accounts.setPassword(teacher.user.id, password);
		await this.repo.afterPasswordSet(teacher.user.id);
		logger.info({ schoolId, teacherId: id }, "Teacher password set by admin");
		const updated = await this.getOrThrow(schoolId, id);
		return toTeacher(updated);
	}

	async setActive(schoolId: string, id: string, isActive: boolean) {
		const teacher = await this.getOrThrow(schoolId, id);
		if (teacher.isActive === isActive) return toTeacher(teacher);
		const row = await this.repo.setActive(id, teacher.user.id, isActive);
		logger.info(
			{ schoolId, teacherId: id, isActive },
			"Teacher status changed",
		);
		return toTeacher(row);
	}

	/** Emails an invitation; logs and returns false if sending fails. */
	private async invite(userId: string, teacherId: string) {
		try {
			await this.accounts.sendInvite(userId);
			return true;
		} catch (err) {
			logger.error({ err, teacherId }, "Teacher invitation email failed");
			return false;
		}
	}

	private async getOrThrow(schoolId: string, id: string) {
		// Scoped to the school: another school's teacher is "not found".
		const teacher = await this.repo.findById(schoolId, id);
		if (!teacher) throw new NotFoundError("Teacher not found");
		return teacher;
	}
}

function toTeacher(row: TeacherRow): TTeacher {
	return {
		id: row.id,
		isActive: row.isActive,
		user: { ...row.user, emailVerified: Boolean(row.user.emailVerified) },
		classTeacherOf: row.classTeacherOf,
		subjectCount: row._count.classSubjects,
	};
}
