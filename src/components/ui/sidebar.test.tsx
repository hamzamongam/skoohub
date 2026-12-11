// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
} from "./sidebar";

// jsdom has no matchMedia; the sidebar's mobile check needs it.
window.matchMedia ??= ((query: string) => ({
	matches: false,
	media: query,
	addEventListener: () => {},
	removeEventListener: () => {},
})) as unknown as typeof window.matchMedia;

// Regression: a tooltip used to replace the `render` element, so sidebar
// links rendered as plain buttons and could not be clicked through.
describe("SidebarMenuButton", () => {
	it.each([
		["with a tooltip", "Schools"],
		["without a tooltip", undefined],
	])("keeps the rendered link %s", (_, tooltip) => {
		render(
			<SidebarProvider>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							tooltip={tooltip}
							render={<a href="/dashboard/schools" />}
						>
							Schools
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarProvider>,
		);
		const link = screen.getByRole("link", { name: "Schools" });
		expect(link.getAttribute("href")).toBe("/dashboard/schools");
	});
});
