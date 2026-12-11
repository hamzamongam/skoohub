import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { EditStudentSkeleton } from "@/features/student/ui/skeletons/EditStudentSkeleton";
import EditStudentView from "@/features/student/ui/views/EditStudentView";

export const metadata: Metadata = { title: "Edit Student" };

export default function EditStudentPage({
	params,
}: PageProps<"/dashboard/students/[studentId]/edit">) {
	return (
		<Suspense fallback={<EditStudentSkeleton />}>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<WithParams params={params} />
			</RoleGuard>
		</Suspense>
	);
}

async function WithParams({
	params,
}: Pick<PageProps<"/dashboard/students/[studentId]/edit">, "params">) {
	const { studentId } = await params;
	return <EditStudentView studentId={studentId} />;
}
