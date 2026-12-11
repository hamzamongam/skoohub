import type { Metadata } from "next";
import { Suspense } from "react";
import { ServerDataTableSkeleton } from "@/components/base/server-datatable";
import { PLATFORM_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { buildUserFilter } from "@/features/user/ui/user-filters";
import { UserView } from "@/features/user/ui/views/UserView";
import { Prefetch } from "@/integrations/tanstack-query/prefetch";
import { toURLSearchParams } from "@/lib/search-params";
import { serverOrpc } from "@/server/orpc/server-client";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage({
	searchParams,
}: PageProps<"/dashboard/users">) {
	return (
		<Suspense fallback={<ServerDataTableSkeleton />}>
			<RoleGuard roles={PLATFORM_ROLES}>
				<UsersWithData searchParams={searchParams} />
			</RoleGuard>
		</Suspense>
	);
}

/** Loads the list and counts on the server (super admins, inside RoleGuard). */
async function UsersWithData({
	searchParams,
}: Pick<PageProps<"/dashboard/users">, "searchParams">) {
	const filter = buildUserFilter(toURLSearchParams(await searchParams));
	return (
		<Prefetch
			queries={(qc) => [
				qc.prefetchQuery(serverOrpc.user.list.queryOptions({ input: filter })),
				qc.prefetchQuery(serverOrpc.user.stats.queryOptions()),
			]}
		>
			<UserView />
		</Prefetch>
	);
}
