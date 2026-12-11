import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import VerifyEmailView from "@/features/auth/ui/views/VerifyEmailView";

export const metadata: Metadata = { title: "Verify email" };

/** Target of the link in the verification email (?token=...). */
export default function VerifyEmailPage({
	searchParams,
}: PageProps<"/auth/verify-email">) {
	return (
		<Suspense>
			<VerifyEmail searchParams={searchParams} />
		</Suspense>
	);
}

async function VerifyEmail({
	searchParams,
}: Pick<PageProps<"/auth/verify-email">, "searchParams">) {
	const { token } = await searchParams;
	if (typeof token !== "string" || !token) notFound();
	return <VerifyEmailView token={token} />;
}
