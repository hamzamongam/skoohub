"use client";

import { useQuery } from "@tanstack/react-query";
import { Award, Calendar, CalendarCheck, Layers, Wallet } from "lucide-react";
import type { FC } from "react";
import { ErrorState } from "@/components/common/ErrorState";
import { PageLayout } from "@/components/layouts/page-layout";
import { useAuth } from "@/features/auth/ui/hooks/useAuth";
import { formatIsoDate, greeting, todayIso } from "@/lib/dates";
import { cn, formatMoney } from "@/lib/utils";
import { orpc } from "@/server/orpc/client";
import StatsCard from "../components/StatsCard";

/** Student home: their class, attendance, latest results and fees. */
const StudentDashboardView: FC = () => {
	const { session } = useAuth();
	const { data, isLoading, error, refetch } = useQuery(
		orpc.dashboard.student.queryOptions(),
	);
	const o = data?.data;
	if (error) return <ErrorState error={error} retry={() => refetch()} />;

	const value = (v: string | number | undefined) =>
		isLoading ? "…" : (v ?? "—");
	const attendance = o?.attendance;
	const latest = o?.results[0];

	return (
		<PageLayout
			title={`${greeting()}, ${session.user.name.split(" ")[0]}`}
			subtitle={
				<>
					<Calendar className="size-4" />
					{formatIsoDate(todayIso())}
				</>
			}
			animate={false}
		>
			<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
				<StatsCard
					title="Class"
					value={value(o ? (o.className ?? "—") : undefined)}
					icon={Layers}
				/>
				<StatsCard
					title="Attendance"
					value={value(
						attendance?.marked
							? `${Math.round((attendance.present / attendance.marked) * 100)}%`
							: undefined,
					)}
					icon={CalendarCheck}
					description={
						attendance &&
						(attendance.marked
							? `Present ${attendance.present} of ${attendance.marked} days`
							: "No attendance marked yet")
					}
				/>
				<StatsCard
					title="Latest result"
					value={value(
						latest ? `${latest.marks}/${latest.maxMarks}` : undefined,
					)}
					icon={Award}
					description={
						latest
							? `${latest.subject} · ${latest.exam}`
							: o && "No results yet"
					}
				/>
				<StatsCard
					title="Fees due"
					value={value(o ? formatMoney(o.fees.outstanding) : undefined)}
					icon={Wallet}
					description={
						o?.fees.nextDue
							? `${o.fees.nextDue.invoiceNumber} due ${formatIsoDate(o.fees.nextDue.dueDate)}`
							: o && "Nothing due"
					}
				/>
			</div>

			<div className="rounded-2xl border bg-background p-6 shadow-sm">
				<h3 className="mb-6 text-lg font-bold tracking-tight">
					Recent results
				</h3>
				{o && o.results.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Your marks appear here once your teachers record them.
					</p>
				) : (
					<ul className="divide-y">
						{o?.results.map((r) => (
							<li
								key={`${r.exam}-${r.subject}`}
								className="flex items-center justify-between py-3"
							>
								<span>
									<span className="font-semibold">{r.subject}</span>
									<span className="ml-2 text-sm text-muted-foreground">
										{r.exam}
									</span>
								</span>
								<span
									className={cn(
										"rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
										r.passed
											? "bg-emerald-500/10 text-emerald-700"
											: "bg-rose-500/10 text-rose-700",
									)}
								>
									{r.marks}/{r.maxMarks}
								</span>
							</li>
						))}
					</ul>
				)}
			</div>
		</PageLayout>
	);
};

export default StudentDashboardView;
