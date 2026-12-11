import { FileQuestion } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BaseButton } from "@/components/base/button";

export const metadata: Metadata = { title: "Page not found" };

/** Unknown URLs and notFound() calls. */
export default function NotFound() {
	return (
		<main className="flex min-h-svh flex-col items-center justify-center p-4 text-center">
			<span className="mb-6 flex size-20 items-center justify-center rounded-full bg-muted">
				<FileQuestion className="size-10 text-muted-foreground" />
			</span>
			<p className="mb-2 font-mono text-sm text-muted-foreground">404</p>
			<h1 className="mb-2 text-3xl font-bold tracking-tight">Page not found</h1>
			<p className="mb-8 max-w-md text-muted-foreground">
				The page you&apos;re looking for doesn&apos;t exist or has moved.
			</p>
			<BaseButton nativeButton={false} render={<Link href="/" />}>
				Go to home
			</BaseButton>
		</main>
	);
}
