import {
	type ColumnDef,
	columnVisibilityFeature,
	createColumnHelper,
	type RowData,
	rowPaginationFeature,
	tableFeatures,
} from "@tanstack/react-table";

/**
 * Features enabled for every <ServerDataTable> (TanStack Table v9 registers
 * features explicitly). Pagination, search and filters run on the server.
 * Column visibility provides getVisibleCells / getVisibleLeafColumns.
 */
export const dataTableFeatures = tableFeatures({
	columnVisibilityFeature,
	rowPaginationFeature,
});

export type DataTableFeatures = typeof dataTableFeatures;

// Columns in one table hold different value types, so TValue stays open.
// biome-ignore lint/suspicious/noExplicitAny: column value types differ per column
export type DataTableColumnDef<TData extends RowData> = ColumnDef<
	DataTableFeatures,
	TData,
	any
>;

/** Typed column helper for ServerDataTable columns. */
export const createDataTableColumnHelper = <
	TData extends RowData & { id: string },
>() => createColumnHelper<DataTableFeatures, TData>();
