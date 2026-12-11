import { redirect } from "next/navigation";

/** "Billing & Fees" is a menu group; its breadcrumb opens Invoices. */
export default function BillingPage() {
	redirect("/dashboard/billing/invoices");
}
