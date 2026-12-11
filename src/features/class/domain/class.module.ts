import "server-only";
import { prisma } from "@/db";
import { ClassRepository } from "./class.repo";
import { ClassService } from "./class.service";

/** Builds the class feature's services (see attendance.module.ts). */
export const classService = new ClassService(new ClassRepository(prisma));
