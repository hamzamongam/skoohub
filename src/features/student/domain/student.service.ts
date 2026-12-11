import "server-only";
import crypto from "node:crypto";
import { env } from "@/config/env";
import {
	canViewClass,
	type TeachingScope,
	visibleClassIds,
	WHOLE_SCHOOL,
} from "@/features/teacher/domain/teaching.policy";
import { auth } from "@/server/auth";
import {
	ConflictError,
	NotFoundError,
	UnauthorizedError,
} from "@/server/errors";
import { logger } from "@/server/logger";
import { toSuccessResponse } from "@/server/orpc/utils";
import type { UploadService } from "@/server/upload.service";
import type { StudentRepository } from "./student.repo";
import type {
	StudentSchemaInputType,
	StudentSchemaOutputType,
} from "./student.schema";
import type { StudentModel } from "./student.types";

/**
 * StudentService handles business logic for student management.
 */
export class StudentService {
	constructor(
		private readonly repo: StudentRepository,
		private readonly uploadService: UploadService,
	) {}
	/**
	 * Creates a student record.
	 * Checks for existing email before creation.
	 */
	async create(data: StudentSchemaInputType, schoolId?: string) {
		logger.debug({ email: data.email }, "Creating student");

		const existing = await this.repo.findByEmail(data.email);
		if (existing) {
			throw new ConflictError(`User with email "${data.email}" already exists`);
		}
		if (!schoolId) {
			throw new UnauthorizedError(`School ID is required`);
		}
		await this.assertClassInSchool(data.classId, schoolId);

		const tempPassword = crypto.randomUUID();

		// Separate User data from StudentProfile data
		const { name, email, image, ...profileData } = data;

		let imageUrl: string | null = null;
		let imageKey: string | null = null;
		if (image) {
			if (typeof image === "string") {
				imageUrl = image;
			} else {
				const result = await this.uploadService.createUploadUrl({
					file: image,
					folder: "students",
				});
				imageUrl = result.url;
				imageKey = result.key;
			}
		}

		const { user } = await auth.api.createUser({
			body: {
				data: {
					schoolId,
					image: imageUrl,
				},
				email,
				password: tempPassword,
				name,
				role: "student",
			},
		});

		const student = await this.repo.create({
			...profileData,
			imageKey,
			userId: user.id ?? null,
		});

		logger.info({ student }, "Student created successfully");

		// Trigger password reset flow for the new user (Invitation)
		const baseUrl = env.BETTER_AUTH_URL;

		try {
			await auth.api.requestPasswordReset({
				body: {
					email,
					redirectTo: `${baseUrl}/auth/reset-password`,
				},
			});
			logger.info(
				{ email: data.email },
				"Invitation email sent via Password Reset flow",
			);
		} catch (error) {
			logger.error(
				{ email: data.email, error },
				"Failed to send invitation email",
			);
		}

		return toSuccessResponse(
			this.formatStudentOutput(student),
			"Student created successfully",
		);
	}

	/**
	 * Lists all students for a given school.
	 */
	async list(
		schoolId: string,
		filters?: { search?: string; classId?: string; status?: string },
		scope: TeachingScope = WHOLE_SCHOOL,
	) {
		logger.debug({ schoolId, filters }, "Listing students for school");
		// A teacher sees only the students of their own classes
		const students = await this.repo.listBySchoolId(
			schoolId,
			filters,
			visibleClassIds(scope),
		);
		return toSuccessResponse(students.map((s) => this.formatStudentOutput(s)));
	}

	/**
	 * Deletes a student record.
	 */
	async delete(id: string, schoolId: string) {
		logger.debug({ id }, "Deleting student");
		// Only students of the caller's school may be deleted
		await this.getOwnedOrThrow(id, schoolId);
		const result = await this.repo.deleteUser(id);
		return toSuccessResponse(result, "Student deleted successfully");
	}

	async get(id: string, schoolId: string, scope: TeachingScope = WHOLE_SCHOOL) {
		logger.debug({ id }, "Getting student");
		const student = await this.getOwnedOrThrow(id, schoolId);
		if (!canViewClass(scope, student.classId))
			throw new NotFoundError("Student not found");
		return toSuccessResponse(this.formatStudentOutput(student));
	}

	async update(userId: string, data: StudentSchemaInputType, schoolId: string) {
		logger.debug({ userId }, "Updating student");
		// Separate User data from StudentProfile data
		const { name, email, phone, image, ...profileData } = data;

		// Fetch current student (for its imageKey) and verify it is in the caller's school
		const currentStudent = await this.getOwnedOrThrow(userId, schoolId);
		await this.assertClassInSchool(profileData.classId, schoolId);

		let imageUrl: string | null | undefined;
		let imageKey: string | null | undefined;
		const oldImageKey = currentStudent.imageKey;

		if (image) {
			if (typeof image === "string") {
				imageUrl = image;
				// imageKey remains undefined (do not update)
			} else {
				// Upload (and validate) the new file first: if it's rejected, the
				// current photo is untouched.
				const result = await this.uploadService.createUploadUrl({
					file: image,
					folder: "students",
				});
				imageUrl = result.url;
				imageKey = result.key;
			}
		} else if (image === null) {
			// Image removed
			imageUrl = null;
			imageKey = null;
		}

		let student: Awaited<ReturnType<typeof this.repo.update>>;
		try {
			student = await this.repo.update(userId, {
				...profileData,
				name,
				image: imageUrl,
				phone,
				...(imageKey !== undefined && { imageKey }),
			});
		} catch (err) {
			// The record still points at the old photo; drop the new upload.
			if (imageKey) await this.deleteImageQuietly(imageKey);
			throw err;
		}

		if (!student) {
			if (imageKey) await this.deleteImageQuietly(imageKey);
			throw new NotFoundError("Student not found");
		}

		// Only now that the record no longer points at it, remove the old photo.
		if (imageKey !== undefined && oldImageKey && oldImageKey !== imageKey) {
			await this.deleteImageQuietly(oldImageKey);
		}
		return toSuccessResponse(
			this.formatStudentOutput(student),
			"Student updated successfully",
		);
	}

	/** Deletes a stored image; a failure only leaves an orphaned file, so log it. */
	private async deleteImageQuietly(key: string) {
		try {
			await this.uploadService.deleteImage(key);
		} catch (err) {
			logger.error({ err, key }, "Deleting student image failed");
		}
	}

	/**
	 * Loads a student by user id and verifies it belongs to the given school.
	 * A student of another school is reported as "not found" so ids are not leaked.
	 */
	private async getOwnedOrThrow(userId: string, schoolId: string) {
		const student = await this.repo.findStudentById(userId);
		if (!student || student.user.schoolId !== schoolId) {
			throw new NotFoundError("Student not found");
		}
		return student;
	}

	/** Rejects assigning a student to a class of another school. */
	private async assertClassInSchool(
		classId: string | null | undefined,
		schoolId: string,
	) {
		if (!classId) return;
		if (!(await this.repo.classBelongsToSchool(classId, schoolId))) {
			throw new NotFoundError("Class not found");
		}
	}

	private formatStudentOutput(student: StudentModel): StudentSchemaOutputType {
		const { user, ...studentProfile } = student;
		return {
			...studentProfile,
			class: {
				id: studentProfile.class?.id ?? "",
				name: studentProfile.class?.name ?? "",
			},
			...user,
			id: user.id, // Ensure we use the User ID
			profileId: studentProfile.id,
			isActive: true, // TODO: Get from user if available, defaulting to true as per schema
			schoolId: user.schoolId,
		};
	}
}
