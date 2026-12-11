import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
	homePathFor,
	requireSession,
} from "@/features/auth/domain/auth.functions";
import CreateSchoolView from "@/features/school/ui/views/CreateSchoolView";

export const metadata: Metadata = { title: "Set up your school" };

/** School setup for a verified account that has no school yet. */
export default function LinkSchoolPage() {
	return (
		<Suspense>
			<LinkSchool />
		</Suspense>
	);
}

async function LinkSchool() {
	const session = await requireSession();
	// Accounts that already belong to a school have nothing to set up here.
	if (session.user.role !== "user") redirect(homePathFor(session));
	return <CreateSchoolView />;
}
