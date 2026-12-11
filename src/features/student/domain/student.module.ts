import "server-only";
import { prisma } from "@/db";
import { UploadService } from "@/server/upload.service";
import { StudentRepository } from "./student.repo";
import { StudentService } from "./student.service";

/** Builds the student feature's services (see attendance.module.ts). */
export const studentService = new StudentService(
	new StudentRepository(prisma),
	new UploadService(),
);
