import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import CreateStudentView from "@/features/student/ui/views/CreateStudentView";

export const metadata: Metadata = { title: "Add Student" };

export default function StudentsAddPage() {
	return (
		<Suspense>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<CreateStudentView />
			</RoleGuard>
		</Suspense>
	);
}
