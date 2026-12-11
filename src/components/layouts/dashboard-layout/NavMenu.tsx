"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { getSidebarMenus } from "@/config/nav-config";
import type { TUserRole } from "@/config/roles";
import { cn } from "@/lib/utils";

const isCurrent = (pathname: string, url: string) =>
	pathname === url || (url !== "/dashboard" && pathname.startsWith(`${url}/`));

/**
 * Sidebar links for a role (all items the role may see; everyone's links
 * when `role` is undefined, e.g. while the session loads).
 */
export function NavMenu({ role }: { role?: TUserRole }) {
	const pathname = usePathname();

	return (
		<SidebarMenu className="gap-1">
			{getSidebarMenus(role).map((item) => {
				const isActive = item.items
					? item.items.some((sub) => isCurrent(pathname, sub.url))
					: isCurrent(pathname, item.url);

				if (!item.items?.length) {
					return (
						<SidebarMenuItem key={item.title}>
							<SidebarMenuButton
								tooltip={item.title}
								render={
									<Link
										href={item.url}
										className={cn(
											"h-11 px-4 rounded-xl hover:bg-primary/5 hover:text-primary transition-all duration-300 group/btn",
											isActive &&
												"bg-primary/10 text-primary opacity-100 font-bold",
										)}
									/>
								}
							>
								<item.icon className="size-5 transition-transform group-hover/btn:scale-110" />
								<span className="text-sm font-semibold tracking-tight">
									{item.title}
								</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
					);
				}

				return (
					<Collapsible
						key={item.title}
						defaultOpen={isActive}
						className="group/collapsible"
					>
						<SidebarMenuItem>
							<CollapsibleTrigger
								render={
									<SidebarMenuButton
										tooltip={item.title}
										className={cn(
											"h-11 px-4 rounded-xl hover:bg-primary/5 hover:text-primary transition-all duration-300 group/btn",
											isActive && "bg-primary/10 text-primary font-bold",
										)}
									/>
								}
							>
								<item.icon className="size-5 transition-transform group-hover/btn:scale-110" />
								<span className="text-sm font-semibold tracking-tight">
									{item.title}
								</span>
								<ChevronRight className="ml-auto size-4 opacity-40 transition-transform duration-300 group-data-[state=open]/collapsible:rotate-90 group-hover/btn:opacity-100" />
							</CollapsibleTrigger>
							<CollapsibleContent>
								<SidebarMenuSub className="ml-4 pl-4 border-l-2 border-primary/10 gap-1 mt-1">
									{item.items.map((sub) => (
										<SidebarMenuSubItem key={sub.title}>
											<SidebarMenuSubButton
												render={
													<Link
														href={sub.url}
														className={cn(
															"h-9 px-3 rounded-lg hover:bg-primary/5 hover:text-primary transition-colors font-medium opacity-70 hover:opacity-100",
															pathname === sub.url &&
																"bg-primary/10 text-primary opacity-100 font-bold",
														)}
													/>
												}
											>
												<span className="text-xs font-medium">{sub.title}</span>
											</SidebarMenuSubButton>
										</SidebarMenuSubItem>
									))}
								</SidebarMenuSub>
							</CollapsibleContent>
						</SidebarMenuItem>
					</Collapsible>
				);
			})}
		</SidebarMenu>
	);
}
