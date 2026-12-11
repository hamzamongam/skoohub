import "server-only";
import { prisma } from "@/db";
import { ExamRepository } from "./exam.repo";
import { ExamService } from "./exam.service";

/** Builds the exam feature's services (see attendance.module.ts). */
export const examService = new ExamService(new ExamRepository(prisma));
