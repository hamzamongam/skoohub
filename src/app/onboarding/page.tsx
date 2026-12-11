import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
	homePathFor,
	requireSession,
} from "@/features/auth/domain/auth.functions";
import OnboardingWizard from "@/features/onboarding/ui/views/OnboardingWizard";

export const metadata: Metadata = { title: "Set up your school" };

/** First-run setup (academic year, classes, staff) for a new school admin. */
export default function OnboardingPage() {
	return (
		<Suspense>
			<Onboarding />
		</Suspense>
	);
}

async function Onboarding() {
	const session = await requireSession();
	const { role, onboardingStatus } = session.user;
	if (role !== "schoolAdmin" || onboardingStatus !== "PENDING")
		redirect(homePathFor(session));
	return <OnboardingWizard />;
}
