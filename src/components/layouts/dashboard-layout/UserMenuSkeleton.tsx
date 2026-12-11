import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder for the user menu while the session loads. */
export function UserMenuSkeleton() {
	return (
		<div className="flex items-center gap-2 px-2">
			<Skeleton className="size-8 rounded-lg" />
			<div className="hidden sm:grid gap-1">
				<Skeleton className="h-3 w-20" />
				<Skeleton className="h-2.5 w-14" />
			</div>
		</div>
	);
}
