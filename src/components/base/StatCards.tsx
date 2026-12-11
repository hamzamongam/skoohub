"use client";

import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface StatCard {
	/** Identifies the card; passed to onSelect (e.g. a list tab value). */
	key: string;
	label: string;
	/** undefined while loading (shows a skeleton). */
	value: number | undefined;
	icon: LucideIcon;
	/** Icon colors, e.g. "text-sky-600 bg-sky-500/10". */
	tone: string;
}

/**
 * Row of summary cards. With onSelect, cards are buttons (e.g. switch the
 * list tab) and the one matching activeKey is highlighted.
 */
export function StatCards({
	cards,
	activeKey,
	onSelect,
}: {
	cards: StatCard[];
	activeKey?: string;
	onSelect?: (key: string) => void;
}) {
	return (
		<div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
			{cards.map((card) => {
				const active = activeKey === card.key;
				const content = (
					<>
						<span className="flex items-start justify-between gap-2">
							<span className="text-sm font-medium text-muted-foreground">
								{card.label}
							</span>
							<span
								className={cn(
									"flex size-9 items-center justify-center rounded-xl",
									card.tone,
								)}
							>
								<card.icon className="size-4.5" />
							</span>
						</span>
						{card.value === undefined ? (
							<Skeleton className="h-9 w-14" />
						) : (
							<span className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
								{card.value.toLocaleString()}
							</span>
						)}
					</>
				);
				const className =
					"relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 bg-card p-4 text-left shadow-xs md:p-5";
				if (!onSelect)
					return (
						<div key={card.key} className={className}>
							{content}
						</div>
					);
				return (
					<button
						key={card.key}
						type="button"
						aria-pressed={active}
						onClick={() => onSelect(card.key)}
						className={cn(
							className,
							"transition-all duration-200 outline-none hover:-translate-y-0.5 hover:border-border hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring motion-reduce:hover:translate-y-0",
							// Active: brand ring and a bar along the bottom edge.
							active &&
								"border-primary/50 ring-3 ring-primary/10 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary hover:border-primary/50",
						)}
					>
						{content}
					</button>
				);
			})}
		</div>
	);
}
