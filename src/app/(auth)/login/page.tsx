import type { Metadata } from "next";
import { Suspense } from "react";
import AuthLoginView from "@/features/auth/ui/views/AuthLoginView";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
	// The view reads ?redirect=, a runtime value: render it inside <Suspense>.
	return (
		<Suspense>
			<AuthLoginView />
		</Suspense>
	);
}
