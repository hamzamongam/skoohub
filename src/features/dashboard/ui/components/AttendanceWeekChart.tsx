"use client";

import { formatShortIsoDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Present % per day for the last 7 days; days with no attendance marked are grey. */
export function AttendanceWeekChart({
	days,
}: {
	days: { date: string; present: number; marked: number }[];
}) {
	const anyMarked = days.some((d) => d.marked > 0);
	return (
		<div className="flex h-full flex-col">
			{!anyMarked && (
				<p className="mb-4 text-sm text-muted-foreground">
					No attendance marked in the last 7 days.
				</p>
			)}
			<div className="flex flex-1 items-end gap-3 px-1">
				{days.map((day) => {
					const rate = day.marked
						? Math.round((day.present / day.marked) * 100)
						: null;
					return (
						<div
							key={day.date}
							className="flex h-full flex-1 flex-col items-center justify-end gap-2"
						>
							<span className="text-xs font-bold tabular-nums">
								{rate === null ? "—" : `${rate}%`}
							</span>
							<div
								className={cn(
									"w-full rounded-xl transition-all",
									rate === null
										? "bg-muted"
										: "bg-linear-to-t from-primary/30 to-primary",
								)}
								style={{
									height: rate === null ? "6%" : `${Math.max(rate, 4)}%`,
								}}
								title={
									rate === null
										? "Not marked"
										: `${day.present} of ${day.marked} present`
								}
							/>
							<span className="text-[10px] font-bold uppercase text-muted-foreground">
								{formatShortIsoDate(day.date)}
							</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}
