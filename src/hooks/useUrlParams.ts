"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { readListParams } from "@/lib/search-params";

type ParamValue = string | number | undefined;

/**
 * List filters kept in the URL, so they survive reloads and can be shared.
 * `setParams` merges changes; empty, "all" and page 1 are removed from the
 * URL, and any change without a `page` resets to the first page.
 */
export function useUrlParams() {
	const params = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();

	const setParams = useCallback(
		(changes: Record<string, ParamValue>) => {
			const next = new URLSearchParams(params);
			if (!("page" in changes)) next.delete("page");
			for (const [key, value] of Object.entries(changes)) {
				if (
					value === undefined ||
					value === "" ||
					value === "all" ||
					value === 1
				)
					next.delete(key);
				else next.set(key, String(value));
			}
			const query = next.toString();
			router.replace(query ? `${pathname}?${query}` : pathname, {
				scroll: false,
			});
		},
		[params, pathname, router],
	);

	/** Common list params: ?tab=&search=&page= */
	const { tab, search, page } = readListParams(params);

	return {
		params,
		setParams,
		tab,
		search,
		page,
		setTab: (value: string) => setParams({ tab: value }),
		setSearch: (value: string) => setParams({ search: value }),
		setPage: (value: number) => setParams({ page: value }),
	};
}
