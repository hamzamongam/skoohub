import { oc } from "@orpc/contract";
import { SuccessResponseSchema } from "@/server/orpc/utils";
import {
	SchoolOverviewSchema,
	StudentOverviewSchema,
	TeacherOverviewSchema,
} from "./dashboard.schema";

/** Dashboard home data, one overview per role. */
export const dashboardContract = oc.router({
	school: oc.output(SuccessResponseSchema(SchoolOverviewSchema)),
	teacher: oc.output(SuccessResponseSchema(TeacherOverviewSchema)),
	student: oc.output(SuccessResponseSchema(StudentOverviewSchema)),
});
