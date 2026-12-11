import { beforeEach, describe, expect, it, vi } from "vitest";
import { SchoolService } from "@/features/school/domain/school.service";
import type { PrismaClient } from "@/generated/prisma/client";
import type { UserRole } from "@/generated/prisma/enums";
import { auth } from "@/server/auth";
import {
	BadRequestError,
	ConflictError,
	UnauthorizedError,
} from "@/server/errors";
import { AuthRepository } from "./auth.repo";
import { AuthService } from "./auth.service";

const reqHeaders = new Headers({ "x-forwarded-for": "203.0.113.1" });

describe("AuthService", () => {
	let service: AuthService;
	let repo: AuthRepository;
	let schoolService: SchoolService;

	beforeEach(() => {
		repo = new AuthRepository({
			user: { findUnique: vi.fn(), update: vi.fn() },
		} as unknown as PrismaClient);
		schoolService = new SchoolService({} as any); // Mocked below
		service = new AuthService(repo, schoolService);
		vi.clearAllMocks();
	});

	describe("login", () => {
		it("should login successfully", async () => {
			const input = { email: "test@example.com", password: "password123" };
			const mockSession = {
				user: {
					id: "1",
					email: input.email,
					name: "Test",
					role: "schoolAdmin",
				},
				token: "secret-session-token",
			};

			vi.mocked(auth.api.signInEmail).mockResolvedValue(mockSession as any);

			const result = await service.login(input, reqHeaders);

			expect(auth.api.signInEmail).toHaveBeenCalledWith({
				body: {
					email: input.email,
					password: input.password,
				},
				headers: reqHeaders,
			});
			// Only public user fields: the session token stays in the cookie
			expect(result).toEqual({
				success: true,
				message: "Successfully signed in",
				data: {
					id: "1",
					email: input.email,
					name: "Test",
					image: null,
					role: "schoolAdmin",
				},
			});
			expect(JSON.stringify(result)).not.toContain("secret-session-token");
		});

		it("should throw UnauthorizedError on login failure", async () => {
			const input = { email: "wrong@example.com", password: "wrong" };
			vi.mocked(auth.api.signInEmail).mockRejectedValue(
				new UnauthorizedError("Invalid credentials"),
			);

			await expect(service.login(input, reqHeaders)).rejects.toThrow(
				UnauthorizedError,
			);
		});
	});

	describe("signUp", () => {
		it("should create an account successfully", async () => {
			const input = {
				email: "new@test.com",
				name: "New User",
				password: "password123",
			};
			const mockUser = {
				id: "user-1",
				createdAt: new Date(),
				updatedAt: new Date(),
				email: input.email,
				emailVerified: false,
				name: input.name,
				role: "user" as UserRole,
			};

			vi.mocked(auth.api.signUpEmail).mockResolvedValue({
				user: mockUser as any,
				token: "token",
			});

			const result = await service.signUp(input, reqHeaders);

			expect(auth.api.signUpEmail).toHaveBeenCalledWith({
				body: {
					email: input.email,
					name: input.name,
					password: input.password,
				},
				headers: reqHeaders,
			});
			// role must never be sent from sign-up; the server assigns the default
			const call = vi.mocked(auth.api.signUpEmail).mock.calls[0][0] as {
				body: Record<string, unknown>;
			};
			expect(call.body).not.toHaveProperty("role");
			expect(result).toEqual({
				success: true,
				message: "Account created successfully",
				data: {
					id: mockUser.id,
					email: mockUser.email,
					name: mockUser.name,
					image: null,
					role: "user",
				},
			});
		});

		it("should throw BadRequestError if sign up fails", async () => {
			vi.mocked(auth.api.signUpEmail).mockResolvedValue(null as any);
			await expect(
				service.signUp(
					{ email: "a@b.com", name: "a", password: "p" },
					reqHeaders,
				),
			).rejects.toThrow(BadRequestError);
		});
	});

	describe("createSchoolProfile", () => {
		beforeEach(() => {
			// The account is a school-less user unless a test says otherwise.
			vi.spyOn(repo, "claimSchoolAdmin").mockResolvedValue(true);
			vi.spyOn(repo, "releaseSchoolAdmin").mockResolvedValue();
		});

		it("refuses when the account was already claimed (parallel request)", async () => {
			vi.spyOn(repo, "claimSchoolAdmin").mockResolvedValue(false);
			const create = vi.spyOn(schoolService, "create");
			await expect(
				service.createSchoolProfile("user-1", { schoolName: "Test School" }),
			).rejects.toThrow(ConflictError);
			expect(create).not.toHaveBeenCalled();
		});

		it("gives the account back if creating the school fails", async () => {
			vi.spyOn(schoolService, "getBySlug").mockRejectedValue(
				new Error("Not found"),
			);
			vi.spyOn(schoolService, "create").mockRejectedValue(new Error("db"));
			const link = vi.spyOn(repo, "linkUserToSchool");
			await expect(
				service.createSchoolProfile("user-1", { schoolName: "Test School" }),
			).rejects.toThrow("db");
			expect(repo.releaseSchoolAdmin).toHaveBeenCalledWith("user-1");
			expect(link).not.toHaveBeenCalled();
		});

		it("should create profile and link owner successfully", async () => {
			const userId = "user-1";
			const input = { schoolName: "Test School", logo: "logo.png" };
			const mockSchool = {
				id: "school-1",
				name: input.schoolName,
				slug: "test-school",
			};

			vi.spyOn(schoolService, "getBySlug").mockRejectedValue(
				new Error("Not found"),
			);
			vi.spyOn(schoolService, "create").mockResolvedValue({
				success: true,
				data: mockSchool,
			} as any);
			vi.spyOn(repo, "linkUserToSchool").mockResolvedValue({} as any);

			const result = await service.createSchoolProfile(userId, input);

			expect(schoolService.create).toHaveBeenCalledWith(
				expect.objectContaining({
					name: input.schoolName,
					logo: input.logo,
				}),
			);
			expect(repo.linkUserToSchool).toHaveBeenCalledWith(
				userId,
				mockSchool.id,
				"schoolAdmin",
			);
			expect(result.success).toBe(true);
			expect(result.data).toEqual(mockSchool);
		});

		it("should handle slug collisions during generation", async () => {
			const userId = "user-1";
			const input = { schoolName: "Test School" };
			const mockSchool = {
				id: "school-2",
				name: input.schoolName,
				slug: "test-school-1",
			};

			// First attempt: slug exists
			vi.spyOn(schoolService, "getBySlug")
				.mockResolvedValueOnce({
					id: "school-1",
					name: "Other",
					slug: "test-school",
				} as any)
				.mockRejectedValueOnce(new Error("Not found")); // Second check: available

			vi.spyOn(schoolService, "create").mockResolvedValue({
				success: true,
				data: mockSchool,
			} as any);
			vi.spyOn(repo, "linkUserToSchool").mockResolvedValue({} as any);

			await service.createSchoolProfile(userId, input);

			expect(schoolService.create).toHaveBeenCalledWith(
				expect.objectContaining({
					slug: "test-school-1",
				}),
			);
		});
	});

	describe("me", () => {
		it("returns the signed-in user but never the session token", async () => {
			const headers = new Headers();
			const mockSession = {
				user: {
					id: "1",
					name: "Test",
					email: "test@example.com",
					role: "schoolAdmin",
					schoolId: "school-1",
					onboardingStatus: "COMPLETED",
				},
				session: { id: "s1", token: "secret-session-token" },
			};
			vi.mocked(auth.api.getSession).mockResolvedValue(mockSession as any);

			const result = await service.me(headers);

			expect(auth.api.getSession).toHaveBeenCalledWith({ headers });
			expect(result).toEqual({
				success: true,
				message: "Action completed successfully",
				data: {
					user: {
						id: "1",
						name: "Test",
						email: "test@example.com",
						image: null,
						role: "schoolAdmin",
						schoolId: "school-1",
						onboardingStatus: "COMPLETED",
					},
				},
			});
			expect(JSON.stringify(result)).not.toContain("secret-session-token");
		});

		it("should throw UnauthorizedError if not authenticated", async () => {
			const headers = new Headers();
			vi.mocked(auth.api.getSession).mockResolvedValue(null);

			await expect(service.me(headers)).rejects.toThrow(UnauthorizedError);
		});
	});

	describe("verifyEmail", () => {
		it("should verify the token with better-auth", async () => {
			vi.mocked(auth.api.verifyEmail).mockResolvedValue({
				status: true,
			} as any);

			const result = await service.verifyEmail("token-123", reqHeaders);

			expect(auth.api.verifyEmail).toHaveBeenCalledWith({
				query: { token: "token-123" },
				headers: reqHeaders,
			});
			expect(result).toEqual(
				expect.objectContaining({ message: "Email verified successfully" }),
			);
		});

		it("should propagate an invalid/expired token error", async () => {
			vi.mocked(auth.api.verifyEmail).mockRejectedValue(
				new Error("invalid token"),
			);
			await expect(service.verifyEmail("bad", reqHeaders)).rejects.toThrow(
				"invalid token",
			);
		});
	});

	describe("forgotPassword", () => {
		it("should trigger requestPasswordReset successfully", async () => {
			const email = "test@example.com";
			vi.mocked(auth.api.requestPasswordReset).mockResolvedValue(null as any);

			const result = await service.forgotPassword(email);

			expect(auth.api.requestPasswordReset).toHaveBeenCalledWith({
				body: {
					email,
					redirectTo: expect.stringContaining("/auth/invite/accept"),
				},
			});
			expect(result).toEqual({
				success: true,
				message: "Password reset email sent",
				data: null,
			});
		});
	});
});
