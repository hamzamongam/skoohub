import "server-only";
import { prisma } from "@/db";
import { BillingRepository } from "./billing.repo";
import { BillingService } from "./billing.service";

/** Builds the billing feature's services (see attendance.module.ts). */
export const billingService = new BillingService(new BillingRepository(prisma));
