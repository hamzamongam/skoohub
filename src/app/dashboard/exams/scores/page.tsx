import type { Metadata } from "next";
import { Suspense } from "react";
import { STAFF_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import EnterScoresView from "@/features/exam/ui/views/EnterScoresView";

export const metadata: Metadata = { title: "Record Scores" };

export default function ExamsScoresPage() {
	return (
		<Suspense>
			<RoleGuard roles={STAFF_ROLES}>
				<EnterScoresView />
			</RoleGuard>
		</Suspense>
	);
}
