"use client";

import NavSearch, {
	type NavSearchItem,
} from "@/components/layouts/dashboard-layout/NavSearch";
import { getSidebarMenus } from "@/config/nav-config";
import { useAuth } from "../hooks/useAuth";

/** "Go to page" search over the signed-in role's menu. Suspends like useAuth. */
export function RoleNavSearch() {
	const { session } = useAuth();
	const items: NavSearchItem[] = getSidebarMenus(session.user.role).flatMap(
		(item) =>
			item.items?.length
				? item.items.map((sub) => ({
						title: sub.title,
						group: item.title,
						url: sub.url,
					}))
				: [{ title: item.title, url: item.url }],
	);
	// Group pages can repeat a child's URL (e.g. Students > All Students).
	const unique = items.filter(
		(item, i) => items.findIndex((other) => other.url === item.url) === i,
	);
	return <NavSearch items={unique} />;
}
