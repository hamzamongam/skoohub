import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder for a ServerDataTable while its view suspends (same card layout). */
export function ServerDataTableSkeleton({ rows = 6 }: { rows?: number }) {
	return (
		<div className="w-full overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xs">
			<div className="flex flex-col gap-3 border-b border-border/60 p-4 lg:flex-row lg:justify-between">
				<Skeleton className="h-9 w-72 rounded-full" />
				<Skeleton className="h-9 w-full lg:w-80" />
			</div>
			<div className="space-y-3 p-4">
				{Array.from({ length: rows }, (_, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder rows never reorder
					<Skeleton key={`skeleton-${i}`} className="h-8 w-full" />
				))}
			</div>
		</div>
	);
}
