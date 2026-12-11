import "server-only";
import { implement } from "@orpc/server";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import type { Context } from "@/server/orpc/context";
import {
	requiredAuthMiddleware,
	requireRole,
	requireSchool,
} from "@/server/orpc/middleware";
import { toSuccessResponse } from "@/server/orpc/utils";
import { billingContract } from "./billing.contract";
import { billingService } from "./billing.module";

// School admins only, always scoped to the caller's school (context.schoolId).
const os = implement(billingContract)
	.$context<Context>()
	.use(requiredAuthMiddleware)
	.use(requireRole(...SCHOOL_ADMIN_ROLES))
	.use(requireSchool);

export const billingRouter = os.router({
	createFeeCategory: os.createFeeCategory.handler(async ({ input, context }) =>
		toSuccessResponse(
			await billingService.createFeeCategory(context.schoolId, input),
		),
	),
	listFeeCategories: os.listFeeCategories.handler(async ({ context }) =>
		toSuccessResponse(await billingService.listFeeCategories(context.schoolId)),
	),
	deleteFeeCategory: os.deleteFeeCategory.handler(async ({ input, context }) =>
		toSuccessResponse(
			await billingService.deleteFeeCategory(context.schoolId, input.id),
		),
	),
	createInvoice: os.createInvoice.handler(async ({ input, context }) =>
		toSuccessResponse(
			await billingService.createInvoice(context.schoolId, input),
		),
	),
	listInvoices: os.listInvoices.handler(async ({ input, context }) =>
		toSuccessResponse(
			await billingService.listInvoices(context.schoolId, input),
		),
	),
	getInvoiceDetails: os.getInvoiceDetails.handler(async ({ input, context }) =>
		toSuccessResponse(
			await billingService.getInvoiceDetails(context.schoolId, input.id),
		),
	),
	recordPayment: os.recordPayment.handler(async ({ input, context }) =>
		toSuccessResponse(
			await billingService.recordPayment(context.schoolId, input),
		),
	),
});
