"use client";

import { useUrlParams } from "@/hooks/useUrlParams";
import { buildSchoolFilter } from "../school-filters";

export { PAGE_SIZE, SCHOOL_TABS } from "../school-filters";

/** School list filters stored in the URL (?tab=&search=&page=). */
export function useSchoolFilters() {
	const { params, tab, search, page, setTab, setSearch, setPage } =
		useUrlParams();
	return {
		filter: buildSchoolFilter(params),
		tab,
		search,
		page,
		setTab,
		setSearch,
		setPage,
	};
}
