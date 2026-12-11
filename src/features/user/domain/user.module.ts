import "server-only";
import { prisma } from "@/db";
import { betterAuthAdminApi } from "./user.admin-api";
import { UserRepository } from "./user.repo";
import { UserService } from "./user.service";

/** Builds the user feature's services (see attendance.module.ts). */
export const userService = new UserService(
	new UserRepository(prisma),
	betterAuthAdminApi,
);
