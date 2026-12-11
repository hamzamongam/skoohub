import type { Metadata, Viewport } from "next";
import { AppProviders } from "@/components/providers/AppProviders";
import { appConfig } from "@/config/app";
import { env } from "@/config/env";
import { ComingSoonView } from "@/features/site/ui/views/ComingSoonView";
import "./globals.css";

export const metadata: Metadata = {
	title: { default: appConfig.title, template: `%s | ${appConfig.name}` },
	description: appConfig.description,
	keywords: [...appConfig.keywords],
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
	return (
		// next-themes sets the theme class before hydration.
		<html lang="en" suppressHydrationWarning>
			<body>
				<AppProviders>
					{/* SHOW_COMING_SOON=on hides the whole site behind a holding page. */}
					{env.SHOW_COMING_SOON ? <ComingSoonView /> : children}
				</AppProviders>
			</body>
		</html>
	);
}
