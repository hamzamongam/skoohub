import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import FeeCategoriesView from "@/features/billing/ui/views/FeeCategoriesView";

export const metadata: Metadata = { title: "Fee Categories" };

export default function BillingFeesPage() {
	return (
		<Suspense>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<FeeCategoriesView />
			</RoleGuard>
		</Suspense>
	);
}
