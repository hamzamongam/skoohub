import type { Metadata } from "next";
import { Suspense } from "react";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import InvoiceDetailsView from "@/features/billing/ui/views/InvoiceDetailsView";

export const metadata: Metadata = { title: "Invoice" };

export default function InvoicePage({
	params,
}: PageProps<"/dashboard/billing/invoices/[invoiceId]">) {
	return (
		<Suspense>
			<RoleGuard roles={SCHOOL_ADMIN_ROLES}>
				<WithParams params={params} />
			</RoleGuard>
		</Suspense>
	);
}

async function WithParams({
	params,
}: Pick<PageProps<"/dashboard/billing/invoices/[invoiceId]">, "params">) {
	const { invoiceId } = await params;
	return <InvoiceDetailsView invoiceId={invoiceId} />;
}
