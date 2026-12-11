"use client"; // Error boundaries must be Client Components.

import "./globals.css";

/**
 * Last-resort error page, used when the root layout itself fails. It replaces
 * the root layout, so it renders its own <html>/<body> and can't rely on the
 * theme provider: it follows the OS color scheme instead.
 */
export default function GlobalError({
	retry,
}: {
	error: unknown;
	retry: () => void;
}) {
	return (
		<html lang="en">
			<head>
				{/* Match the OS theme: the app's theme provider isn't loaded here. */}
				<script
					// biome-ignore lint/security/noDangerouslySetInnerHtml: fixed string, no user input
					dangerouslySetInnerHTML={{
						__html:
							"if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')",
					}}
				/>
			</head>
			<body className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-4 text-center text-foreground">
				<title>Something went wrong</title>
				<h1 className="text-2xl font-bold">Something went wrong</h1>
				<p className="text-muted-foreground">
					The app couldn&apos;t load. Please try again.
				</p>
				<button
					type="button"
					onClick={() => retry()}
					className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
				>
					Try again
				</button>
			</body>
		</html>
	);
}
