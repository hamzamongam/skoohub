"use client";

import {
	keepPreviousData,
	type QueryKey,
	type UseQueryOptions,
	useQuery,
} from "@tanstack/react-query";

/** Shape of SuccessResponseWithPaginationSchema (server/orpc/utils.ts). */
type PaginatedResponse<TItem> = {
	data: TItem[];
	meta: { total: number; page: number; totalPages: number };
};

// One shared empty array, so tables don't see "new data" on every render.
const NO_ITEMS: never[] = [];

/**
 * A paginated list query for DataTable. Keeps the previous page on screen
 * while the next loads, and reports loading while a new page or filter
 * replaces the rows.
 *   const list = usePaginatedList(orpc.task.getAll.queryOptions({ input: filter }));
 *   <TaskListTable data={list.items} isLoading={list.isLoading} pageCount={list.pageCount} … />
 */
export function usePaginatedList<
	TItem,
	TError = Error,
	TKey extends QueryKey = QueryKey,
>(
	options: UseQueryOptions<
		PaginatedResponse<TItem>,
		TError,
		PaginatedResponse<TItem>,
		TKey
	>,
) {
	const { data, isLoading, isFetching, isPlaceholderData } = useQuery({
		...options,
		placeholderData: keepPreviousData,
	});
	return {
		items: data?.data ?? (NO_ITEMS as TItem[]),
		total: data?.meta.total ?? 0,
		pageCount: data?.meta.totalPages ?? 0,
		isLoading: isLoading || (isFetching && isPlaceholderData),
	};
}
