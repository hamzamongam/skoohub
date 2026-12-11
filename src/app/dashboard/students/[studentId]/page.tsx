import type { Metadata } from "next";
import { Suspense } from "react";
import { STAFF_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import StudentDetailView from "@/features/student/ui/views/StudentDetailView";

export const metadata: Metadata = { title: "Student" };

export default function StudentPage({
	params,
}: PageProps<"/dashboard/students/[studentId]">) {
	return (
		<Suspense>
			<RoleGuard roles={STAFF_ROLES}>
				<WithParams params={params} />
			</RoleGuard>
		</Suspense>
	);
}

async function WithParams({
	params,
}: Pick<PageProps<"/dashboard/students/[studentId]">, "params">) {
	const { studentId } = await params;
	return <StudentDetailView studentId={studentId} />;
}
