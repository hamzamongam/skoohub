import { SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

// Fixed widths: SidebarMenuSkeleton's random ones can't be prerendered.
const WIDTHS = ["70%", "55%", "80%", "60%", "75%"];

/** Sidebar placeholder while the session (and so the role's menu) loads. */
export function NavMenuSkeleton() {
	return (
		<SidebarMenu className="gap-1">
			{WIDTHS.map((width) => (
				<SidebarMenuItem
					key={width}
					className="flex h-11 items-center gap-2 px-4"
				>
					<Skeleton className="size-5 rounded-md" />
					<Skeleton
						className="h-4 group-data-[collapsible=icon]:hidden"
						style={{ width }}
					/>
				</SidebarMenuItem>
			))}
		</SidebarMenu>
	);
}
