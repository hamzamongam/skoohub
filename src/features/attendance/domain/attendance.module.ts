import "server-only";
import { prisma } from "@/db";
import { AttendanceRepository } from "./attendance.repo";
import { AttendanceService } from "./attendance.service";

/**
 * Builds the attendance feature's services from their dependencies. The only
 * domain file that imports the database client; tests build services with fakes.
 */
export const attendanceService = new AttendanceService(
	new AttendanceRepository(prisma),
);
