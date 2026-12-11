"use client";

import { type PaginationState, useTable } from "@tanstack/react-table";
import {
	ChevronLeft,
	ChevronRight,
	ChevronsLeft,
	ChevronsRight,
	SearchX,
} from "lucide-react";
import { type ReactNode, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { DataTableSearch } from "./DataTableSearch";
import { type DataTableTab, DataTableTabs } from "./DataTableTabs";
import { type DataTableColumnDef, dataTableFeatures } from "./features";

export interface ServerDataTableProps<TData extends { id: string }> {
	columns: DataTableColumnDef<TData>[];
	data: TData[];
	isLoading?: boolean;
	className?: string;
	/** Server-side pagination (pageIndex is 0-based). */
	pageIndex: number;
	pageSize: number;
	pageCount: number;
	onPageChange: (pageIndex: number) => void;
	/** Debounced server-side search; omit to hide the search box. */
	searchValue?: string;
	onSearchChange?: (value: string) => void;
	searchPlaceholder?: string;
	/** Filter tabs above the table (e.g. by status). */
	tabs?: DataTableTab[];
	activeTab?: string;
	onTabChange?: (value: string) => void;
	/** Extra controls next to the search box. */
	toolbarActions?: ReactNode;
}

const CELL = "py-3 first:pl-4 last:pr-4";
const PAGE_BUTTON =
	"flex size-8 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

/**
 * Server-driven data table: tabs, debounced search and pagination all run on
 * the server (the client only renders the current page). Follows
 * next-example's DataTable (TanStack Table v9).
 */
export function ServerDataTable<TData extends { id: string }>({
	columns,
	data,
	isLoading,
	className,
	pageIndex,
	pageSize,
	pageCount,
	onPageChange,
	searchValue,
	onSearchChange,
	searchPlaceholder,
	tabs,
	activeTab,
	onTabChange,
	toolbarActions,
}: ServerDataTableProps<TData>) {
	// Serial number column, counted across pages.
	const allColumns = useMemo<DataTableColumnDef<TData>[]>(
		() => [
			{
				id: "slNo",
				header: () => <span className="block w-10 text-center">#</span>,
				cell: ({ row }) => (
					<span className="block w-10 text-center font-mono text-xs text-muted-foreground">
						{pageIndex * pageSize + row.index + 1}
					</span>
				),
			},
			...columns,
		],
		[columns, pageIndex, pageSize],
	);

	const pagination: PaginationState = { pageIndex, pageSize };
	const table = useTable({
		features: dataTableFeatures,
		columns: allColumns,
		data,
		getRowId: (row) => row.id,
		manualPagination: true,
		pageCount,
		state: { pagination },
		onPaginationChange: (updater) => {
			const next =
				typeof updater === "function" ? updater(pagination) : updater;
			if (next.pageIndex !== pageIndex) onPageChange(next.pageIndex);
		},
	});

	const columnCount = table.getVisibleLeafColumns().length;
	const rows = table.getRowModel().rows;

	return (
		<div
			className={cn(
				"relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xs",
				className,
			)}
		>
			{/* Toolbar: filter tabs, then search and extra controls. */}
			<div className="flex flex-col gap-3 border-b border-border/60 p-3 md:p-4 lg:flex-row lg:items-center lg:justify-between">
				{tabs ? (
					<DataTableTabs tabs={tabs} value={activeTab} onChange={onTabChange} />
				) : (
					<span />
				)}
				<div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:justify-end">
					{onSearchChange && (
						<DataTableSearch
							value={searchValue}
							onChange={onSearchChange}
							placeholder={searchPlaceholder}
						/>
					)}
					{toolbarActions}
				</div>
			</div>

			<Table>
				<TableHeader className="bg-muted/40">
					{table.getHeaderGroups().map((headerGroup) => (
						<TableRow
							key={headerGroup.id}
							className="border-border/60 hover:bg-transparent"
						>
							{headerGroup.headers.map((header) => (
								<TableHead
									key={header.id}
									className="h-10 text-xs font-medium text-muted-foreground first:pl-4 last:pr-4"
								>
									{header.isPlaceholder ? null : (
										<table.FlexRender header={header} />
									)}
								</TableHead>
							))}
						</TableRow>
					))}
				</TableHeader>
				<TableBody>
					{isLoading ? (
						Array.from({ length: 5 }, (_, row) => (
							<TableRow
								// biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder rows never reorder
								key={`skeleton-row-${row}`}
								className="border-border/60"
							>
								{Array.from({ length: columnCount }, (_, cell) => (
									<TableCell
										// biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder cells never reorder
										key={`skeleton-cell-${row}-${cell}`}
										className={CELL}
									>
										<Skeleton className="h-5 w-full" />
									</TableCell>
								))}
							</TableRow>
						))
					) : rows.length ? (
						rows.map((row) => (
							<TableRow
								key={row.id}
								className="border-border/60 transition-colors hover:bg-muted/40"
							>
								{row.getVisibleCells().map((cell) => (
									<TableCell key={cell.id} className={CELL}>
										<table.FlexRender cell={cell} />
									</TableCell>
								))}
							</TableRow>
						))
					) : (
						<TableRow className="hover:bg-transparent">
							<TableCell colSpan={columnCount} className="h-56">
								<div className="flex flex-col items-center justify-center gap-3 text-center">
									<span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
										<SearchX className="size-5" />
									</span>
									<span>
										<span className="block text-sm font-medium">
											No results
										</span>
										<span className="block text-sm text-muted-foreground">
											Nothing matches this view yet.
										</span>
									</span>
								</div>
							</TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>

			<div className="flex items-center justify-end gap-4 border-t border-border/60 px-4 py-3">
				<span className="text-sm text-muted-foreground tabular-nums">
					Page{" "}
					<span className="font-medium text-foreground">{pageIndex + 1}</span>{" "}
					of {Math.max(pageCount, 1)}
				</span>
				<div className="flex items-center gap-1">
					<button
						type="button"
						className={cn(PAGE_BUTTON, "hidden lg:flex")}
						onClick={() => table.firstPage()}
						disabled={!table.getCanPreviousPage()}
						aria-label="First page"
					>
						<ChevronsLeft className="size-4" />
					</button>
					<button
						type="button"
						className={PAGE_BUTTON}
						onClick={() => table.previousPage()}
						disabled={!table.getCanPreviousPage()}
						aria-label="Previous page"
					>
						<ChevronLeft className="size-4" />
					</button>
					<button
						type="button"
						className={PAGE_BUTTON}
						onClick={() => table.nextPage()}
						disabled={!table.getCanNextPage()}
						aria-label="Next page"
					>
						<ChevronRight className="size-4" />
					</button>
					<button
						type="button"
						className={cn(PAGE_BUTTON, "hidden lg:flex")}
						onClick={() => table.lastPage()}
						disabled={!table.getCanNextPage()}
						aria-label="Last page"
					>
						<ChevronsRight className="size-4" />
					</button>
				</div>
			</div>
		</div>
	);
}
