"use client";

import { useQuery } from "@tanstack/react-query";
import {
	BookOpen,
	Calendar,
	CalendarCheck,
	GraduationCap,
	Layers,
} from "lucide-react";
import Link from "next/link";
import type { FC } from "react";
import { ErrorState } from "@/components/common/ErrorState";
import { PageLayout } from "@/components/layouts/page-layout";
import { useAuth } from "@/features/auth/ui/hooks/useAuth";
import { formatIsoDate, greeting, timeAgo, todayIso } from "@/lib/dates";
import { orpc } from "@/server/orpc/client";
import StatsCard from "../components/StatsCard";

/** Teacher home: their class, subjects and today's attendance. */
const TeacherDashboardView: FC = () => {
	const { session } = useAuth();
	const { data, isLoading, error, refetch } = useQuery(
		orpc.dashboard.teacher.queryOptions(),
	);
	const o = data?.data;
	if (error) return <ErrorState error={error} retry={() => refetch()} />;

	const lead = o?.classTeacherOf;
	const today = lead?.attendanceToday;
	const value = (v: string | number | undefined) =>
		isLoading ? "…" : (v ?? "—");
	const classCount = o
		? new Set(o.assignments.map((a) => a.classId)).size
		: undefined;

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
					title="Class teacher of"
					value={value(lead ? lead.name : isLoading ? undefined : "—")}
					icon={Layers}
					description={
						lead ? `${lead.students} students` : o && "Not a class teacher"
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
						lead
							? today?.marked
								? `${today.present} of ${today.marked} present in ${lead.name}`
								: `Not marked yet for ${lead.name}`
							: o && "Only for your own class"
					}
				/>
				<StatsCard
					title="Subjects taught"
					value={value(o?.assignments.length)}
					icon={BookOpen}
					description={
						o && `Across ${classCount} class${classCount === 1 ? "" : "es"}`
					}
				/>
				<StatsCard
					title="Students"
					value={value(o?.studentCount)}
					icon={GraduationCap}
					description="In the classes you teach or lead"
				/>
			</div>

			<div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
				<div className="rounded-2xl border bg-background p-6 shadow-sm lg:col-span-2">
					<div className="mb-6 flex items-center justify-between">
						<h3 className="text-lg font-bold tracking-tight">My subjects</h3>
						{lead && (
							<Link
								href="/dashboard/students/attendance"
								className="text-sm font-semibold text-primary hover:underline"
							>
								Mark attendance
							</Link>
						)}
					</div>
					{o && o.assignments.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							No subjects assigned yet. Your school admin assigns subjects to
							classes.
						</p>
					) : (
						<ul className="divide-y">
							{o?.assignments.map((a) => (
								<li
									key={`${a.classId}-${a.subject}`}
									className="flex items-center justify-between py-3"
								>
									<span className="font-semibold">{a.subject}</span>
									<span className="text-sm text-muted-foreground">
										{a.className}
									</span>
								</li>
							))}
						</ul>
					)}
				</div>

				<div className="rounded-2xl border bg-background p-6 shadow-sm">
					<div className="mb-6 flex items-center justify-between">
						<h3 className="text-lg font-bold tracking-tight">Recent exams</h3>
						<Link
							href="/dashboard/exams/scores"
							className="text-sm font-semibold text-primary hover:underline"
						>
							Record scores
						</Link>
					</div>
					{o && o.recentExams.length === 0 ? (
						<p className="text-sm text-muted-foreground">No exams yet.</p>
					) : (
						<ul className="space-y-3">
							{o?.recentExams.map((exam) => (
								<li key={exam.id} className="flex items-center justify-between">
									<span className="font-medium">{exam.name}</span>
									<span className="text-xs text-muted-foreground">
										{timeAgo(exam.createdAt)}
									</span>
								</li>
							))}
						</ul>
					)}
				</div>
			</div>
		</PageLayout>
	);
};

export default TeacherDashboardView;
