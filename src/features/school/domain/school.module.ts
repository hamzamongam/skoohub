import "server-only";
import { prisma } from "@/db";
import { userService } from "@/features/user/domain/user.module";
import { SchoolRepository } from "./school.repo";
import { SchoolService } from "./school.service";

/** Builds the school feature's services (see attendance.module.ts). */
export const schoolService = new SchoolService(
	new SchoolRepository(prisma),
	userService,
);
