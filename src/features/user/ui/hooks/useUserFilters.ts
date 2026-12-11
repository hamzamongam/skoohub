"use client";

import { useUrlParams } from "@/hooks/useUrlParams";
import { buildUserFilter } from "../user-filters";

export { PAGE_SIZE, USER_TABS } from "../user-filters";

/** User list filters stored in the URL (?tab=&search=&page=). */
export function useUserFilters(schoolId?: string) {
	const { params, tab, search, page, setTab, setSearch, setPage } =
		useUrlParams();
	return {
		filter: buildUserFilter(params, schoolId),
		tab,
		search,
		page,
		setTab,
		setSearch,
		setPage,
	};
}
