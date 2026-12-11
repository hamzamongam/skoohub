import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { StaffView } from "@/features/teacher/ui/views/StaffView";

export const metadata: Metadata = { title: "Staff" };

export default function StaffPage() {
	return (
		<Suspense>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<StaffView />
			</RoleGuard>
		</Suspense>
	);
}
