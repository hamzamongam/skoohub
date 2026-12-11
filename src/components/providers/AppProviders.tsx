"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { TanStackQueryProvider } from "@/integrations/tanstack-query/root-provider";

/** Client-side providers shared by every page. */
export function AppProviders({ children }: { children: ReactNode }) {
	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
		>
			<TanStackQueryProvider>
				{children}
				<Toaster richColors closeButton position="top-center" />
			</TanStackQueryProvider>
		</ThemeProvider>
	);
}
