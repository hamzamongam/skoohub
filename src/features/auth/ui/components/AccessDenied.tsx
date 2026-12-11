"use client";

import { ArrowLeft, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/** Shown when a signed-in user opens a page their role can't access. */
export function AccessDenied({
	message = "You don't have permission to view this page.",
}: {
	message?: string;
}) {
	const router = useRouter();

	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center p-4 text-center">
			<span className="mb-6 flex size-20 items-center justify-center rounded-full bg-destructive/10 ring-8 ring-destructive/5">
				<ShieldAlert className="size-10 text-destructive" />
			</span>
			<h1 className="mb-2 text-3xl font-bold tracking-tight">Access denied</h1>
			<p className="mb-1 text-lg text-foreground/80">{message}</p>
			<p className="mb-8 max-w-md text-sm text-muted-foreground">
				Ask your school administrator for access if you think you should have
				it.
			</p>
			<div className="flex gap-3">
				<Button variant="outline" onClick={() => router.back()}>
					<ArrowLeft className="size-4" />
					Go back
				</Button>
				<Button nativeButton={false} render={<Link href="/dashboard" />}>
					Go to dashboard
				</Button>
			</div>
		</div>
	);
}
