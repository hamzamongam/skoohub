import "server-only";
import { prisma } from "@/db";
import { betterAuthTeacherAccounts } from "./teacher.accounts";
import { TeacherRepository } from "./teacher.repo";
import { TeacherService } from "./teacher.service";

/** Builds the teacher feature's services (see attendance.module.ts). */
export const teacherService = new TeacherService(
	new TeacherRepository(prisma),
	betterAuthTeacherAccounts,
);
