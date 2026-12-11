import {
	type ColumnDef,
	columnFilteringFeature,
	columnVisibilityFeature,
	createFilteredRowModel,
	createPaginatedRowModel,
	createSortedRowModel,
	filterFn_arrIncludes,
	filterFn_equals,
	filterFn_includesString,
	filterFn_weakEquals,
	type RowData,
	rowPaginationFeature,
	rowSelectionFeature,
	rowSortingFeature,
	sortFn_alphanumeric,
	sortFn_basic,
	sortFn_datetime,
	sortFn_text,
	tableFeatures,
} from "@tanstack/react-table";

/**
 * Features for the client-side <DataTable>: it filters, sorts and pages the
 * rows it is given in the browser (TanStack Table v9 registers features,
 * row models and filter/sort functions explicitly).
 */
export const clientTableFeatures = tableFeatures({
	columnFilteringFeature,
	columnVisibilityFeature,
	rowPaginationFeature,
	rowSelectionFeature,
	rowSortingFeature,
	filteredRowModel: createFilteredRowModel(),
	sortedRowModel: createSortedRowModel(),
	paginatedRowModel: createPaginatedRowModel(),
	// Built-ins the "auto" filter/sort picks from, per column value type.
	filterFns: {
		includesString: filterFn_includesString,
		equals: filterFn_equals,
		weakEquals: filterFn_weakEquals,
		arrIncludes: filterFn_arrIncludes,
	},
	sortFns: {
		alphanumeric: sortFn_alphanumeric,
		text: sortFn_text,
		datetime: sortFn_datetime,
		basic: sortFn_basic,
	},
});

export type ClientTableFeatures = typeof clientTableFeatures;

/** Column definition for <DataTable>. */
// biome-ignore lint/suspicious/noExplicitAny: column value types differ per column
export type ClientColumnDef<TData extends RowData> = ColumnDef<
	ClientTableFeatures,
	TData,
	any
>;
