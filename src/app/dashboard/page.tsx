import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardHomeView } from "@/features/dashboard/ui/views/DashboardHomeView";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
	// The view picks its layout from the session: wait for it inside <Suspense>.
	return (
		<Suspense>
			<DashboardHomeView />
		</Suspense>
	);
}
