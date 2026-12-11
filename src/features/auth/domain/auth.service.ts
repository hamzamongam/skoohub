import "server-only";
import { env } from "@/config/env";
import { toRole } from "@/config/roles";
import type { SchoolService } from "@/features/school/domain/school.service";
import { auth } from "@/server/auth";
import {
	BadRequestError,
	ConflictError,
	UnauthorizedError,
} from "@/server/errors";
import { logger } from "@/server/logger";
import { toSuccessResponse } from "@/server/orpc/utils";
import type { AuthRepository } from "./auth.repo";
import type { ChangePasswordInput, TLoginSchema } from "./auth.schema";
import { toClientSession } from "./auth.session";

/**
 * AuthService handles the core authentication logic for the SaaS platform.
 * It integrates Better-Auth for identity management and handles specialized
 * flows like school registration/onboarding.
 */
export class AuthService {
	constructor(
		private repo: AuthRepository,
		private schoolService: SchoolService,
	) {}

	/**
	 * Authenticates a user using email and password.
	 * @param input - The login credentials (email and password).
	 * @returns The session object from Better-Auth.
	 * @throws {UnauthorizedError} if login fails.
	 */
	async login(input: TLoginSchema, headers: Headers) {
		logger.info({ email: input.email }, "Login attempt");
		// Headers let Better Auth read the client IP; nextCookies sets the session cookie.
		const result = await auth.api.signInEmail({
			body: { email: input.email, password: input.password },
			headers,
		});
		logger.info({ userId: result.user.id }, "Login successful");
		// Only the user's public fields: the session token stays in the HTTP-only cookie.
		return toSuccessResponse(
			this.toSessionUser(result.user),
			"Successfully signed in",
		);
	}

	/** Narrows a Better Auth user to the fields the client may see. */
	toSessionUser(user: {
		id: string;
		name: string;
		email: string;
		image?: string | null;
		role?: unknown;
	}) {
		const { id, name, email, image } = user;
		return { id, name, email, image: image ?? null, role: toRole(user.role) };
	}

	/**
	 * Step 1: Account Creation (The Identity)
	 * Registers the user and triggers email verification.
	 */
	async signUp(
		input: { email: string; name: string; password: string },
		headers: Headers,
	) {
		logger.info({ email: input.email }, "User sign-up attempt");

		const existingUser = await this.repo.isUserExisting(input.email);
		if (existingUser) {
			throw new BadRequestError("User already exists");
		}

		const resp = await auth.api.signUpEmail({
			body: {
				email: input.email,
				name: input.name,
				password: input.password,
				// role is assigned server-side (defaultRole "user"); it cannot be set at sign-up
			},
			headers,
		});

		if (!resp?.user) {
			throw new BadRequestError("Account creation failed");
		}

		logger.info(
			{ userId: resp.user.id },
			"Account created, verification pending",
		);
		return toSuccessResponse(
			this.toSessionUser(resp.user),
			"Account created successfully",
		);
	}

	/**
	 * Step 2: resetPassword (The User)
	 * Resets the password for the verified user.
	 */
	async resetPassword(token: string, newPassword: string) {
		if (!token) {
			throw new BadRequestError("Token is required");
		}

		logger.info("Resetting password");

		await auth.api.resetPassword({
			body: {
				newPassword,
				token,
			},
		});

		logger.info("Password reset successfully");

		return toSuccessResponse("", "Password reset successfully");
	}

	/**
	 * Confirms the token from the verification email. better-auth marks the email
	 * verified and, with autoSignInAfterVerification, sets the session cookie.
	 */
	async verifyEmail(token: string, headers: Headers) {
		logger.info("Verifying email address");
		// With autoSignInAfterVerification, nextCookies sets the new session cookie.
		await auth.api.verifyEmail({ query: { token }, headers });
		logger.info("Email verified successfully");
		return toSuccessResponse(null, "Email verified successfully");
	}

	async forgotPassword(email: string) {
		logger.info({ email }, "Requesting password reset");
		const baseUrl = env.BETTER_AUTH_URL;
		await auth.api.requestPasswordReset({
			body: {
				email,
				redirectTo: `${baseUrl}/auth/invite/accept`,
			},
		});
		return toSuccessResponse(null, "Password reset email sent");
	}

	/**
	 * Step 2: Tenant Profile (The School)
	 * Creates the school profile and links the verified user as Owner.
	 */

	async changePassword(input: ChangePasswordInput, headers: Headers) {
		// better-auth resolves the user from the session cookie in the headers
		await auth.api.changePassword({
			body: input,
			headers,
		});

		logger.info("Password changed successfully");

		return toSuccessResponse("", "Password changed successfully");
	}

	async logout(headers: Headers) {
		await auth.api.signOut({
			headers,
		});

		logger.info("User logged out successfully");

		return toSuccessResponse("", "User logged out successfully");
	}

	async createSchoolProfile(
		userId: string,
		input: {
			schoolName: string;
			logo?: string;
			address?: string;
			website?: string;
		},
	) {
		logger.info(
			{ userId, schoolName: input.schoolName },
			"Creating school profile",
		);

		// 1. Claim the account first, so parallel requests (a double click, a
		// script) can't each create a school: only one claim succeeds.
		if (!(await this.repo.claimSchoolAdmin(userId)))
			throw new ConflictError("This account already has a school");

		let school: Awaited<ReturnType<SchoolService["create"]>> | undefined;
		try {
			// 2. Create the school
			school = await this.schoolService.create({
				name: input.schoolName,
				slug: await this.generateSlug(input.schoolName),
				logo: input.logo,
				address: input.address,
				website: input.website,
			});
			// 3. Link the user to it as its admin (owner)
			await this.repo.linkUserToSchool(userId, school.data.id, "schoolAdmin");
		} catch (err) {
			// Undo both steps so no admin-less school is left behind
			if (school) await this.schoolService.delete(school.data.id);
			await this.repo.releaseSchoolAdmin(userId);
			throw err;
		}

		logger.info(
			{ schoolId: school.data.id, userId },
			"School profile created and linked",
		);

		return toSuccessResponse(
			school.data,
			"School profile created successfully",
		);
	}

	private async generateSlug(name: string): Promise<string> {
		let slug = name
			.toLowerCase()
			.replace(/ /g, "-")
			.replace(/[^\w-]+/g, "");

		// Ensure uniqueness (basic check)
		let existing = await this.schoolService.getBySlug(slug).catch(() => null);
		let counter = 1;
		while (existing) {
			const newSlug = `${slug}-${counter}`;
			existing = await this.schoolService.getBySlug(newSlug).catch(() => null);
			if (!existing) {
				slug = newSlug;
				break;
			}
			counter++;
		}
		return slug;
	}

	/**
	 * Retrieves the current authenticated session.
	 * @param headers - Request headers containing session cookies/tokens.
	 * @returns The signed-in user (never the session token).
	 * @throws {UnauthorizedError} if no session is active.
	 */
	async me(headers: Headers) {
		const session = await auth.api.getSession({
			headers,
		});

		if (!session) {
			logger.warn("Session check failed: no active session");
			throw new UnauthorizedError("No active session");
		}

		logger.debug({ userId: session.user.id }, "Session validated");
		return toSuccessResponse(toClientSession(session.user));
	}
}
