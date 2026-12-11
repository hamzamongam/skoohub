import "server-only";
import { prisma } from "@/db";
import { SubjectRepository } from "./subject.repo";
import { SubjectService } from "./subject.service";

/** Builds the subject feature's services (see attendance.module.ts). */
export const subjectService = new SubjectService(new SubjectRepository(prisma));
