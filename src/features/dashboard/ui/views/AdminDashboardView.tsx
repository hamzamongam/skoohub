"use client";

import { useQuery } from "@tanstack/react-query";
import {
	Calendar,
	CalendarCheck,
	GraduationCap,
	Layers,
	Receipt,
	UserPlus,
	UserSquare2,
	Wallet,
} from "lucide-react";
import Link from "next/link";
import type { FC } from "react";
import { ErrorState } from "@/components/common/ErrorState";
import { PageLayout } from "@/components/layouts/page-layout";
import { useAuth } from "@/features/auth/ui/hooks/useAuth";
import { formatIsoDate, greeting, timeAgo, todayIso } from "@/lib/dates";
import { cn, formatMoney } from "@/lib/utils";
import { orpc } from "@/server/orpc/client";
import type { TSchoolOverview } from "../../domain/dashboard.schema";
import { AttendanceWeekChart } from "../components/AttendanceWeekChart";
import StatsCard from "../components/StatsCard";
import { SetupProgress } from "../widgets/SetupProgress";

const ACTIVITY_STYLE: Record<
	TSchoolOverview["recent"][number]["kind"],
	{ icon: React.ElementType; color: string }
> = {
	student: { icon: GraduationCap, color: "bg-sky-500/15 text-sky-600" },
	teacher: { icon: UserPlus, color: "bg-violet-500/15 text-violet-600" },
	payment: { icon: Wallet, color: "bg-emerald-500/15 text-emerald-600" },
	exam: { icon: CalendarCheck, color: "bg-amber-500/15 text-amber-600" },
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** School admin home: live figures for the admin's own school. */
const AdminDashboardView: FC = () => {
	const { session } = useAuth();
	const { data, isLoading, error, refetch } = useQuery(
		orpc.dashboard.school.queryOptions(),
	);
	const o = data?.data;
	const firstName = session.user.name.split(" ")[0];

	if (error) return <ErrorState error={error} retry={() => refetch()} />;

	const allSetUp = o && Object.values(o.setup).every(Boolean);
	const today = o?.attendanceToday;
	const value = (v: string | number | undefined) =>
		isLoading ? "…" : (v ?? "—");

	return (
		<PageLayout
			title={
				<>
					{greeting()}, <br />
					<span className="text-gradient">{firstName}.</span>
				</>
			}
			subtitle={
				<>
					<Calendar className="size-4" />
					{formatIsoDate(todayIso())}
					{o && ` · ${o.schoolName}`}
					{o?.currentSession && ` · Session ${o.currentSession}`}
				</>
			}
			animate={false} // Parent already animates
		>
			{o && !allSetUp && (
				<div className="pt-4 pb-4">
					<SetupProgress setup={o.setup} />
				</div>
			)}

			<div className="grid grid-cols-1 gap-6 pt-4 md:grid-cols-2 lg:grid-cols-4">
				<StatsCard
					title="Students"
					value={value(o?.students.active)}
					icon={GraduationCap}
					description={o && `${o.students.newThisMonth} admitted this month`}
				/>
				<StatsCard
					title="Teachers"
					value={value(o?.teachers.active)}
					icon={UserSquare2}
					description={
						o &&
						(o.teachers.invitePending
							? `${plural(o.teachers.invitePending, "invitation")} pending`
							: "All invitations accepted")
					}
				/>
				<StatsCard
					title="Classes"
					value={value(o?.classes.total)}
					icon={Layers}
					description={
						o &&
						(o.classes.withoutClassTeacher
							? `${o.classes.withoutClassTeacher} without a class teacher`
							: "Every class has a class teacher")
					}
				/>
				<StatsCard
					title="Attendance today"
					value={value(
						today?.marked
							? `${Math.round((today.present / today.marked) * 100)}%`
							: undefined,
					)}
					icon={CalendarCheck}
					description={
						today &&
						(today.marked
							? `${today.present} of ${today.marked} marked present`
							: "Not marked yet today")
					}
				/>
			</div>

			<div className="grid grid-cols-1 gap-8 pt-4 lg:grid-cols-3">
				<div className="glass-card flex h-[420px] flex-col rounded-[2.5rem] p-8 lg:col-span-2">
					<div className="mb-6 flex items-center justify-between">
						<div className="space-y-1">
							<h3 className="text-heading-lg text-foreground">Attendance</h3>
							<p className="text-xs font-bold text-muted-foreground/60">
								Share of students present, last 7 days
							</p>
						</div>
						<Link
							href="/dashboard/students/attendance"
							className="text-label-caps text-primary hover:underline"
						>
							Mark attendance
						</Link>
					</div>
					{o && <AttendanceWeekChart days={o.attendanceWeek} />}
				</div>

				<div className="space-y-6">
					<div className="glass-card rounded-[2.5rem] p-8">
						<div className="mb-6 flex items-center justify-between">
							<h3 className="text-xl font-black tracking-tighter">Fees</h3>
							<Link
								href="/dashboard/billing/invoices"
								className="text-label-caps text-primary hover:underline"
							>
								Invoices
							</Link>
						</div>
						{o && (
							<dl className="space-y-3 text-sm">
								<div className="flex justify-between">
									<dt className="text-muted-foreground">Invoiced</dt>
									<dd className="font-bold tabular-nums">
										{formatMoney(o.fees.invoiced)}
									</dd>
								</div>
								<div className="flex justify-between">
									<dt className="text-muted-foreground">Collected</dt>
									<dd className="font-bold tabular-nums text-emerald-600">
										{formatMoney(o.fees.collected)}
									</dd>
								</div>
								<div className="flex justify-between">
									<dt className="text-muted-foreground">Outstanding</dt>
									<dd className="font-bold tabular-nums">
										{formatMoney(o.fees.outstanding)}
									</dd>
								</div>
								{o.fees.overdueInvoices > 0 && (
									<p className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-600">
										<Receipt className="size-4" />
										{plural(o.fees.overdueInvoices, "invoice")} overdue
									</p>
								)}
							</dl>
						)}
					</div>

					<div className="glass-card rounded-[2.5rem] p-8">
						<h3 className="mb-6 text-xl font-black tracking-tighter">
							Recent activity
						</h3>
						{o && o.recent.length === 0 && (
							<p className="text-sm text-muted-foreground">
								Nothing yet. Admissions, new teachers, payments and exams show
								up here.
							</p>
						)}
						<ul className="space-y-4">
							{o?.recent.map((item) => {
								const style = ACTIVITY_STYLE[item.kind];
								return (
									<li
										key={`${item.kind}-${item.at}-${item.detail}`}
										className="flex gap-3"
									>
										<span
											className={cn(
												"flex size-8 shrink-0 items-center justify-center rounded-lg",
												style.color,
											)}
										>
											<style.icon className="size-4" />
										</span>
										<div className="min-w-0">
											<p className="text-xs font-black">{item.title}</p>
											<p className="truncate text-xs text-muted-foreground">
												{item.detail}
											</p>
											<p className="text-[10px] text-muted-foreground/60">
												{timeAgo(item.at)}
											</p>
										</div>
									</li>
								);
							})}
						</ul>
					</div>
				</div>
			</div>
		</PageLayout>
	);
};

export default AdminDashboardView;
