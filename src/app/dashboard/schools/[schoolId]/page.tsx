import type { Metadata } from "next";
import { Suspense } from "react";
import { ServerDataTableSkeleton } from "@/components/base/server-datatable";
import { PLATFORM_ROLES } from "@/config/roles";
import { RoleGuard } from "@/features/auth/ui/guards/RoleGuard";
import { SchoolDetailView } from "@/features/school/ui/views/SchoolDetailView";
import { buildUserFilter } from "@/features/user/ui/user-filters";
import { Prefetch } from "@/integrations/tanstack-query/prefetch";
import { toURLSearchParams } from "@/lib/search-params";
import { serverOrpc } from "@/server/orpc/server-client";

export const metadata: Metadata = { title: "School" };

export default function SchoolDetailPage(
	props: PageProps<"/dashboard/schools/[schoolId]">,
) {
	return (
		<Suspense fallback={<ServerDataTableSkeleton />}>
			<RoleGuard roles={PLATFORM_ROLES}>
				<SchoolWithData {...props} />
			</RoleGuard>
		</Suspense>
	);
}

/** Loads the school and its first page of users on the server. */
async function SchoolWithData({
	params,
	searchParams,
}: PageProps<"/dashboard/schools/[schoolId]">) {
	const { schoolId } = await params;
	const userFilter = buildUserFilter(
		toURLSearchParams(await searchParams),
		schoolId,
	);
	return (
		<Prefetch
			queries={(qc) => [
				qc.prefetchQuery(
					serverOrpc.school.getDetail.queryOptions({ input: { id: schoolId } }),
				),
				qc.prefetchQuery(
					serverOrpc.user.list.queryOptions({ input: userFilter }),
				),
			]}
		>
			<SchoolDetailView schoolId={schoolId} />
		</Prefetch>
	);
}
