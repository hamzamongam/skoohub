import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import InvoiceListView from "@/features/billing/ui/views/InvoiceListView";

export const metadata: Metadata = { title: "Invoices" };

export default function BillingInvoicesPage() {
	return (
		<Suspense>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<InvoiceListView />
			</RoleGuard>
		</Suspense>
	);
}
