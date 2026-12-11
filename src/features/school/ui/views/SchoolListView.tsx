"use client";

import { useMemo } from "react";
import { ServerDataTable } from "@/components/base/server-datatable";
import { PageLayout } from "@/components/layouts/page-layout";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { orpc } from "@/server/orpc/client";
import { getSchoolColumns } from "../components/school-columns";
import {
	PAGE_SIZE,
	SCHOOL_TABS,
	useSchoolFilters,
} from "../hooks/useSchoolFilters";
import { CreateSchoolModal } from "../widgets/CreateSchoolModal";
import { SchoolStats } from "../widgets/SchoolStats";

/** Platform school list (super admins). */
export function SchoolListView() {
	const { filter, tab, search, page, setTab, setSearch, setPage } =
		useSchoolFilters();
	const list = usePaginatedList(
		orpc.school.list.queryOptions({ input: filter }),
	);
	const columns = useMemo(() => getSchoolColumns(), []);

	return (
		<PageLayout
			title="Schools"
			subtitle="Every school on the platform and where it is in onboarding"
			actions={<CreateSchoolModal />}
		>
			<div className="space-y-6">
				<SchoolStats
					activeTab={tab}
					// "New" isn't a list filter; the other cards switch tabs.
					onSelect={(key) => key !== "new" && setTab(key)}
				/>
				<ServerDataTable
					columns={columns}
					data={list.items}
					isLoading={list.isLoading}
					tabs={[...SCHOOL_TABS]}
					activeTab={tab}
					onTabChange={setTab}
					searchValue={search}
					onSearchChange={setSearch}
					searchPlaceholder="Search name or slug…"
					pageIndex={page - 1}
					pageSize={PAGE_SIZE}
					pageCount={list.pageCount}
					onPageChange={(index) => setPage(index + 1)}
				/>
			</div>
		</PageLayout>
	);
}
