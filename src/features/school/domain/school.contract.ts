import { oc } from "@orpc/contract";
import z from "zod";
import {
	SuccessResponseSchema,
	SuccessResponseWithPaginationSchema,
} from "@/server/orpc/utils";
import {
	CreateSchoolResultSchema,
	CreateSchoolSchema,
	ManagedSchoolSchema,
	SchoolDetailSchema,
	SchoolFilterSchema,
	SchoolStatsSchema,
	UpdateSchoolSchema,
} from "./school.schema";

/**
 * School contract definitions.
 * Defines the schema for school creation and retrieval.
 */
export const schoolContract = oc.router({
	get: oc
		.input(z.object({ id: z.string() }))
		.output(SuccessResponseSchema(z.any())),
	getCurrent: oc.input(z.void()).output(SuccessResponseSchema(z.any())),

	// Platform management (super admins only), across all schools.
	/** Creates a school and its first admin (who gets an invitation email). */
	create: oc
		.input(CreateSchoolSchema)
		.output(SuccessResponseSchema(CreateSchoolResultSchema)),
	/** Lists schools with search and onboarding-status filters. */
	list: oc
		.input(SchoolFilterSchema)
		.output(SuccessResponseWithPaginationSchema(z.array(ManagedSchoolSchema))),
	/** School totals for the platform overview. */
	stats: oc.output(SuccessResponseSchema(SchoolStatsSchema)),
	/** Any school's details. */
	getDetail: oc
		.input(z.object({ id: z.string() }))
		.output(SuccessResponseSchema(SchoolDetailSchema)),
	/** Edits any school's profile and onboarding status. */
	update: oc
		.input(UpdateSchoolSchema)
		.output(SuccessResponseSchema(SchoolDetailSchema)),
});
