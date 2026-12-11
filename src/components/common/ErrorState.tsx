"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { BaseButton } from "@/components/base/button";

/**
 * Body of the error pages (app/error.tsx, (dashboard)/error.tsx). Server
 * errors arrive with a generic message and a `digest` that matches the
 * server log entry, so show the digest as a reference.
 */
export function ErrorState({
	error,
	retry,
}: {
	error: unknown;
	retry: () => void;
}) {
	const digest =
		error instanceof Error &&
		"digest" in error &&
		typeof error.digest === "string"
			? error.digest
			: undefined;

	return (
		<div className="flex min-h-[60vh] flex-col items-center justify-center p-4 text-center">
			<span className="mb-6 flex size-20 items-center justify-center rounded-full bg-destructive/10 ring-8 ring-destructive/5">
				<TriangleAlert className="size-10 text-destructive" />
			</span>
			<h1 className="mb-2 font-heading text-3xl font-bold tracking-tight">
				Something went wrong
			</h1>
			<p className="mb-8 max-w-md text-muted-foreground">
				The page couldn&apos;t load. Try again; if it keeps happening, contact
				support
				{digest ? " with the reference below" : ""}.
			</p>
			<div className="flex gap-3">
				<BaseButton
					leftIcon={<RotateCcw className="size-4" />}
					onClick={() => retry()}
				>
					Try again
				</BaseButton>
				<BaseButton
					variant="outline"
					nativeButton={false}
					render={<Link href="/" />}
				>
					Go to home
				</BaseButton>
			</div>
			{digest && (
				<p className="mt-8 font-mono text-xs text-muted-foreground">
					Reference: {digest}
				</p>
			)}
		</div>
	);
}
