import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { SessionsView } from "@/features/exam/ui/views/SessionsView";

export const metadata: Metadata = { title: "Sessions" };

export default function SessionsPage() {
	return (
		<Suspense>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<SessionsView />
			</RoleGuard>
		</Suspense>
	);
}
