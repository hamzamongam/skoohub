import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import InviteAcceptView from "@/features/auth/ui/views/InviteAcceptView";

export const metadata: Metadata = { title: "Set your password" };

/** Target of invitation and password-reset emails (?token=...). */
export default function InviteAcceptPage({
	searchParams,
}: PageProps<"/auth/invite/accept">) {
	return (
		<Suspense>
			<InviteAccept searchParams={searchParams} />
		</Suspense>
	);
}

async function InviteAccept({
	searchParams,
}: Pick<PageProps<"/auth/invite/accept">, "searchParams">) {
	const { token } = await searchParams;
	if (typeof token !== "string" || !token) notFound();
	return <InviteAcceptView token={token} />;
}
