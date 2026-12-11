import { beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/server/auth";
import { ConflictError, NotFoundError } from "@/server/errors";
import type { UploadService } from "@/server/upload.service";
import { StudentService } from "./student.service";

vi.mock("@/server/auth", () => ({
	auth: {
		api: {
			createUser: vi.fn(),
		},
	},
}));

describe("StudentService", () => {
	let service: StudentService;
	let repo: any;

	beforeEach(() => {
		repo = {
			findByEmail: vi.fn(),
			create: vi.fn(),
			listBySchoolId: vi.fn(),
			deleteUser: vi.fn(),
			update: vi.fn(),
			findUserById: vi.fn(),
			findStudentById: vi.fn(),
			classBelongsToSchool: vi.fn().mockResolvedValue(true),
		};
		// Fake image storage; no test uploads files.
		const uploads = { createUploadUrl: vi.fn(), deleteImage: vi.fn() };
		service = new StudentService(repo, uploads as unknown as UploadService);
		vi.clearAllMocks();
	});

	describe("create", () => {
		it("should create a student successfully", async () => {
			const data = {
				name: "John Doe",
				email: "john@test.com",
				schoolId: "school-1",
				classId: "class-1",
			};
			const mockUser = {
				id: "user-1",
				name: data.name,
				email: data.email,
				role: "student",
				schoolId: data.schoolId,
				classId: data.classId,
				class: {
					id: "class-1",
					name: "Class 1",
				},
			};
			const mockStudent = {
				user: mockUser,
				id: "student-1", // This is profile ID technically, likely uuid
				userId: "user-1",
			};

			repo.findByEmail.mockResolvedValue(null);
			repo.create.mockResolvedValue(mockStudent);
			(auth.api.createUser as any).mockResolvedValue({
				user: mockUser,
			});

			const result = await service.create(data, data.schoolId);

			expect(repo.findByEmail).toHaveBeenCalledWith(data.email);
			expect(repo.create).toHaveBeenCalledWith(
				expect.objectContaining({
					userId: "user-1",
				}),
			);
			expect(result).toEqual({
				success: true,
				message: "Student created successfully",
				data: {
					name: "John Doe",
					email: "john@test.com",
					role: "student",
					schoolId: "school-1",
					userId: "user-1",
					isActive: true,
					classId: "class-1",
					class: {
						id: "class-1",
						name: "Class 1",
					},
					id: "user-1", // formatStudentOutput overwrites profile ID with User ID
					profileId: "student-1",
				},
			});
		});

		it("should throw ConflictError if email already exists", async () => {
			const data = {
				name: "John Doe",
				email: "john@test.com",
				schoolId: "school-1",
			};
			repo.findByEmail.mockResolvedValue({ id: "student-1" });

			await expect(service.create(data)).rejects.toThrow(ConflictError);
			expect(repo.create).not.toHaveBeenCalled();
		});
	});

	describe("list", () => {
		it("should return a list of students", async () => {
			const schoolId = "school-1";
			const mockUser = {
				id: "user-1",
				name: "John Doe",
				schoolId,
				classId: "class-1",
				class: {
					id: "class-1",
					name: "Class 1",
				},
			};
			const mockStudents = [
				{
					user: mockUser,
					id: "student-1",
				},
			];
			repo.listBySchoolId.mockResolvedValue(mockStudents);

			const result = await service.list(schoolId);

			expect(repo.listBySchoolId).toHaveBeenCalledWith(
				schoolId,
				undefined,
				null,
			);
			expect(result).toEqual({
				success: true,
				message: "Action completed successfully",
				data: [
					{
						id: "user-1",
						profileId: "student-1",
						name: "John Doe",
						schoolId,
						isActive: true,
						classId: "class-1",
						class: {
							id: "class-1",
							name: "Class 1",
						},
					},
				],
			});
		});
	});

	describe("delete", () => {
		it("should delete a student successfully", async () => {
			const id = "student-1";
			const mockDeleted = { id };
			repo.deleteUser.mockResolvedValue(mockDeleted);
			repo.findStudentById.mockResolvedValue({
				user: { id, schoolId: "school-1" },
			});

			const result = await service.delete(id, "school-1");

			expect(repo.deleteUser).toHaveBeenCalledWith(id);
			expect(result).toEqual({
				success: true,
				message: "Student deleted successfully",
				data: mockDeleted,
			});
		});

		it("refuses to delete a student of another school", async () => {
			repo.findStudentById.mockResolvedValue({
				user: { id: "student-x", schoolId: "school-2" },
			});

			await expect(service.delete("student-x", "school-1")).rejects.toThrow(
				NotFoundError,
			);
			expect(repo.deleteUser).not.toHaveBeenCalled();
		});
	});

	describe("get / update", () => {
		it("does not return a student of another school", async () => {
			repo.findStudentById.mockResolvedValue({
				user: { id: "student-x", schoolId: "school-2" },
			});
			await expect(service.get("student-x", "school-1")).rejects.toThrow(
				NotFoundError,
			);
		});

		it("does not update a student of another school", async () => {
			repo.findStudentById.mockResolvedValue({
				user: { id: "student-x", schoolId: "school-2" },
			});
			await expect(
				service.update("student-x", { name: "X" } as any, "school-1"),
			).rejects.toThrow(NotFoundError);
			expect(repo.update).not.toHaveBeenCalled();
		});
	});

	describe("update with a new photo", () => {
		const current = {
			id: "profile-1",
			imageKey: "students/old.png",
			user: { id: "user-1", schoolId: "school-1" },
		};
		const file = new File(["x"], "photo.png", { type: "image/png" });
		let uploads: {
			createUploadUrl: ReturnType<typeof vi.fn>;
			deleteImage: ReturnType<typeof vi.fn>;
		};

		beforeEach(() => {
			uploads = { createUploadUrl: vi.fn(), deleteImage: vi.fn() };
			service = new StudentService(repo, uploads as unknown as UploadService);
			repo.findStudentById.mockResolvedValue(current);
		});

		it("keeps the old photo when the new file is rejected", async () => {
			uploads.createUploadUrl.mockRejectedValue(new Error("Not an image"));
			await expect(
				service.update("user-1", { name: "A", image: file } as any, "school-1"),
			).rejects.toThrow("Not an image");
			expect(uploads.deleteImage).not.toHaveBeenCalled();
			expect(repo.update).not.toHaveBeenCalled();
		});

		it("deletes the old photo only after the record points at the new one", async () => {
			uploads.createUploadUrl.mockResolvedValue({
				url: "https://cdn/new.png",
				key: "students/new.png",
			});
			const order: string[] = [];
			repo.update.mockImplementation(async () => {
				order.push("update");
				return { ...current, imageKey: "students/new.png", class: null };
			});
			uploads.deleteImage.mockImplementation(async (key: string) => {
				order.push(`delete ${key}`);
			});
			await service.update(
				"user-1",
				{ name: "A", image: file } as any,
				"school-1",
			);
			expect(order).toEqual(["update", "delete students/old.png"]);
		});

		it("removes the new upload if saving the record fails", async () => {
			uploads.createUploadUrl.mockResolvedValue({
				url: "https://cdn/new.png",
				key: "students/new.png",
			});
			repo.update.mockRejectedValue(new Error("db down"));
			await expect(
				service.update("user-1", { name: "A", image: file } as any, "school-1"),
			).rejects.toThrow("db down");
			expect(uploads.deleteImage).toHaveBeenCalledWith("students/new.png");
			expect(uploads.deleteImage).not.toHaveBeenCalledWith("students/old.png");
		});
	});
});
