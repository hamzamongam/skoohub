import type { Metadata } from "next";
import { Suspense } from "react";
import { ServerDataTableSkeleton } from "@/components/base/server-datatable";
import { PLATFORM_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { buildSchoolFilter } from "@/features/school/ui/school-filters";
import { SchoolListView } from "@/features/school/ui/views/SchoolListView";
import { Prefetch } from "@/integrations/tanstack-query/prefetch";
import { toURLSearchParams } from "@/lib/search-params";
import { serverOrpc } from "@/server/orpc/server-client";

export const metadata: Metadata = { title: "Schools" };

export default function SchoolsPage({
	searchParams,
}: PageProps<"/dashboard/schools">) {
	return (
		<Suspense fallback={<ServerDataTableSkeleton />}>
			<RoleGuard roles={PLATFORM_ROLES}>
				<SchoolsWithData searchParams={searchParams} />
			</RoleGuard>
		</Suspense>
	);
}

/** Loads the list and totals on the server (super admins, inside RoleGuard). */
async function SchoolsWithData({
	searchParams,
}: Pick<PageProps<"/dashboard/schools">, "searchParams">) {
	const filter = buildSchoolFilter(toURLSearchParams(await searchParams));
	return (
		<Prefetch
			queries={(qc) => [
				qc.prefetchQuery(
					serverOrpc.school.list.queryOptions({ input: filter }),
				),
				qc.prefetchQuery(serverOrpc.school.stats.queryOptions()),
			]}
		>
			<SchoolListView />
		</Prefetch>
	);
}
