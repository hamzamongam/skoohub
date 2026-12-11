"use client";

import { BookOpen } from "lucide-react";
import type * as React from "react";
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@/components/ui/sidebar";

/**
 * Dashboard sidebar shell. The menu is a slot (`nav`) so the app can filter it
 * by the signed-in user's role without this shared component knowing about auth.
 */
export function AppSidebar({
	nav,
	promo,
	...props
}: React.ComponentProps<typeof Sidebar> & {
	nav: React.ReactNode;
	/** Optional card at the bottom of the sidebar (e.g. UpgradeCard). */
	promo?: React.ReactNode;
}) {
	return (
		<Sidebar collapsible="icon" {...props} className="border-r-0 glass">
			<SidebarHeader className="h-16 flex items-center px-4 border-b border-sidebar-border/50">
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							size="lg"
							className="hover:bg-transparent focus-visible:ring-0"
						>
							<div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/30 text-primary-foreground transform transition-transform group-hover:scale-110">
								<BookOpen className="size-6 text-white" />
							</div>
							<div className="grid flex-1 text-left text-sm leading-tight ml-2">
								<span className="truncate font-black text-lg tracking-tighter text-gradient">
									Skoohub
								</span>
								<span className="truncate text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
									Admin Suite
								</span>
							</div>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>
			<SidebarContent className="px-2 py-4">
				<SidebarGroup>
					<SidebarGroupLabel className="px-4 text-label-caps h-auto py-2">
						Platform
					</SidebarGroupLabel>
					{nav}
				</SidebarGroup>

				{promo}
			</SidebarContent>

			<SidebarRail />
		</Sidebar>
	);
}
