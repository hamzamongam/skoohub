import "server-only";
import { prisma } from "@/db";
import { DashboardRepository } from "./dashboard.repo";
import { DashboardService } from "./dashboard.service";

/** Builds the dashboard feature's services (see attendance.module.ts). */
export const dashboardService = new DashboardService(
	new DashboardRepository(prisma),
);
