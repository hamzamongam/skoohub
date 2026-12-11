/** Next.js page `searchParams` object → URLSearchParams (first value wins). */
export function toURLSearchParams(
	searchParams: Record<string, string | string[] | undefined>,
) {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(searchParams)) {
		const first = Array.isArray(value) ? value[0] : value;
		if (first !== undefined) params.set(key, first);
	}
	return params;
}

/** Longest search the list APIs accept (their schemas use it too). */
export const SEARCH_MAX_LENGTH = 120;

/** Reads the standard list params ?tab=&search=&page= (server or client). */
export function readListParams(params: Pick<URLSearchParams, "get">) {
	return {
		tab: params.get("tab") ?? "all",
		// Trimmed to the API limit, so a long shared link still loads.
		search: (params.get("search") ?? "").slice(0, SEARCH_MAX_LENGTH),
		page: Math.max(1, Number(params.get("page")) || 1),
	};
}
