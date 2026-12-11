import { attendanceRouter } from "./attendance/domain/attendance.router";
import { authRouter } from "./auth/domain/auth.router";
import { billingRouter } from "./billing/domain/billing.router";
import { classRouter } from "./class/domain/class.router";
import { dashboardRouter } from "./dashboard/domain/dashboard.router";
import { examRouter } from "./exam/domain/exam.router";
import { onboardingRouter } from "./onboarding/domain/onboarding.router";
import { schoolRouter } from "./school/domain/school.router";
import { studentRouter } from "./student/domain/student.router";
import { subjectRouter } from "./subject/domain/subject.router";
import { teacherRouter } from "./teacher/domain/teacher.router";
import { userRouter } from "./user/domain/user.router";

/** Root oRPC router. Register each feature's router here. */
export const router = {
	auth: authRouter,
	school: schoolRouter,
	onboarding: onboardingRouter,
	student: studentRouter,
	class: classRouter,
	teacher: teacherRouter,
	attendance: attendanceRouter,
	exam: examRouter,
	subject: subjectRouter,
	billing: billingRouter,
	user: userRouter,
	dashboard: dashboardRouter,
};
