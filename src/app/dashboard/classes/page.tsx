import type { Metadata } from "next";
import { Suspense } from "react";
import { STAFF_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { ClassListView } from "@/features/class/ui/views/ClassListView";

export const metadata: Metadata = { title: "Classes" };

export default function ClassesPage() {
	return (
		<Suspense>
			<RoleGuard roles={STAFF_ROLES}>
				<ClassListView />
			</RoleGuard>
		</Suspense>
	);
}
