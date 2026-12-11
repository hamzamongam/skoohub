import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession, homePathFor } from "@/features/auth/domain/auth.functions";

/** Signed-in users don't need the login/register pages. */
async function RedirectIfSignedIn() {
	const session = await getSession();
	if (session) redirect(homePathFor(session));
	return null;
}

export default function Layout({ children }: LayoutProps<"/">) {
	return (
		<>
			<Suspense fallback={null}>
				<RedirectIfSignedIn />
			</Suspense>
			{children}
		</>
	);
}
