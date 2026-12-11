import "server-only";
import { prisma } from "@/db";
import { schoolService } from "@/features/school/domain/school.module";
import { AuthRepository } from "./auth.repo";
import { AuthService } from "./auth.service";

/** Builds the auth feature's services (see attendance.module.ts). */
export const authService = new AuthService(
	new AuthRepository(prisma),
	schoolService,
);
