import "server-only";
import { prisma } from "@/db";
import { teacherService } from "@/features/teacher/domain/teacher.module";
import { OnboardingRepository } from "./onboarding.repo";
import { OnboardingService } from "./onboarding.service";

/** Builds the onboarding feature's services (see attendance.module.ts). */
export const onboardingService = new OnboardingService(
	new OnboardingRepository(prisma),
	teacherService,
);
