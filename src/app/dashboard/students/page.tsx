import type { Metadata } from "next";
import { Suspense } from "react";
import { STAFF_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import StudentListView from "@/features/student/ui/views/StudentListView";

export const metadata: Metadata = { title: "Students" };

export default function StudentsPage() {
	return (
		<Suspense>
			<RoleGuard roles={STAFF_ROLES}>
				<StudentListView />
			</RoleGuard>
		</Suspense>
	);
}
