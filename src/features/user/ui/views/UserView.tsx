"use client";

import { PageLayout } from "@/components/layouts/page-layout";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { orpc } from "@/server/orpc/client";
import { UserListTable } from "../components/UserListTable";
import { PAGE_SIZE, USER_TABS, useUserFilters } from "../hooks/useUserFilters";
import { CreateUserModal } from "../widgets/CreateUserModal";
import { UserStats } from "../widgets/UserStats";

/** Platform user management (super admins): every account on every school. */
export function UserView() {
	const { filter, tab, search, page, setTab, setSearch, setPage } =
		useUserFilters();
	const list = usePaginatedList(orpc.user.list.queryOptions({ input: filter }));

	return (
		<PageLayout
			title="Users"
			subtitle="Every account on the platform: roles, bans and sessions"
			actions={<CreateUserModal />}
		>
			<div className="space-y-6">
				<UserStats activeTab={tab} onSelect={setTab} />
				<UserListTable
					data={list.items}
					isLoading={list.isLoading}
					tabs={[...USER_TABS]}
					activeTab={tab}
					onTabChange={setTab}
					searchValue={search}
					onSearchChange={setSearch}
					searchPlaceholder="Search name or email…"
					pageIndex={page - 1}
					pageSize={PAGE_SIZE}
					pageCount={list.pageCount}
					onPageChange={(index) => setPage(index + 1)}
				/>
			</div>
		</PageLayout>
	);
}
