import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { SuccessResponseWithPagination } from "@/server/orpc/utils";

type Paginated<T> = SuccessResponseWithPagination<T[]>;

/** Updater that replaces an item (matched by id) in a cached paginated list. */
export function updatePaginatedCacheItem<T extends { id: string }>(updated: T) {
	return (old: Paginated<T> | undefined): Paginated<T> | undefined =>
		old && {
			...old,
			data: old.data.map((item) => (item.id === updated.id ? updated : item)),
		};
}

/** Updater that removes an item (by id) from a cached paginated list. */
export function removePaginatedCacheItem<T extends { id: string }>(id: string) {
	return (old: Paginated<T> | undefined): Paginated<T> | undefined =>
		old && {
			...old,
			data: old.data.filter((item) => item.id !== id),
			meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) },
		};
}

/** Applies an updater to every cached query whose key starts with prefixKey. */
export function updateQueriesByPrefix<T>(
	queryClient: QueryClient,
	prefixKey: QueryKey,
	updater: (old: T | undefined) => T | undefined,
) {
	queryClient.setQueriesData<T>({ queryKey: prefixKey }, updater);
}
