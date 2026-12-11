import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { SubjectListView } from "@/features/subject/ui/views/SubjectListView";

export const metadata: Metadata = { title: "Subjects" };

export default function SubjectsPage() {
	return (
		<Suspense>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<SubjectListView />
			</RoleGuard>
		</Suspense>
	);
}
