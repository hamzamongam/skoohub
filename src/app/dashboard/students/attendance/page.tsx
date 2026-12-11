import type { Metadata } from "next";
import { Suspense } from "react";
import { STAFF_ROLES } from "@/config/roles";
import AttendanceView from "@/features/attendance/ui/views/AttendanceView";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";

export const metadata: Metadata = { title: "Attendance" };

export default function StudentsAttendancePage() {
	return (
		<Suspense>
			<RoleGuard roles={STAFF_ROLES}>
				<AttendanceView />
			</RoleGuard>
		</Suspense>
	);
}
