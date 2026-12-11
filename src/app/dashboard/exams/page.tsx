import type { Metadata } from "next";
import { Suspense } from "react";
import { STAFF_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import ExamListView from "@/features/exam/ui/views/ExamListView";

export const metadata: Metadata = { title: "Exams" };

export default function ExamsPage() {
	return (
		<Suspense>
			<RoleGuard roles={STAFF_ROLES}>
				<ExamListView />
			</RoleGuard>
		</Suspense>
	);
}
