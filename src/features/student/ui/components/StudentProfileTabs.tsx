"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpen, Calendar, CreditCard } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ContainerCard } from "@/components/base/ContainerCard";
import { Badge } from "@/components/ui/badge";
import { formatIsoDate } from "@/lib/dates";
import { cn, formatMoney } from "@/lib/utils";
import { orpc } from "@/server/orpc/client";

/** Date-only values are stored at UTC midnight. */
const day = (d: Date | string) =>
	formatIsoDate(new Date(d).toISOString().slice(0, 10));

function Empty({
	icon: Icon,
	title,
	children,
}: {
	icon: typeof Calendar;
	title: string;
	children?: ReactNode;
}) {
	return (
		<ContainerCard className="flex flex-col items-center justify-center border-dashed p-16 text-center">
			<Icon className="mb-4 size-12 text-muted-foreground/30" />
			<h3 className="text-lg font-bold text-muted-foreground">{title}</h3>
			{children && (
				<p className="mt-2 max-w-sm text-sm text-muted-foreground/80">
					{children}
				</p>
			)}
		</ContainerCard>
	);
}

/** Subjects taught in the student's class, and their teachers. */
export function StudentSubjects({ classId }: { classId: string }) {
	const { data, isLoading } = useQuery({
		...orpc.class.listAssignments.queryOptions({ input: { classId } }),
		enabled: !!classId,
	});
	if (!classId) return <Empty icon={BookOpen} title="Not in a class yet" />;
	if (isLoading)
		return <p className="text-sm text-muted-foreground">Loading…</p>;
	const rows = data?.data ?? [];
	if (rows.length === 0)
		return (
			<Empty icon={BookOpen} title="No subjects assigned to this class">
				A school admin assigns them from Classes → Subjects & teachers.
			</Empty>
		);
	return (
		<ContainerCard className="p-0">
			<ul className="divide-y">
				{rows.map((r) => (
					<li
						key={r.subjectId}
						className="flex items-center justify-between px-5 py-3"
					>
						<span className="font-medium">{r.subjectName}</span>
						<span className="text-sm text-muted-foreground">
							{r.teacherName}
						</span>
					</li>
				))}
			</ul>
		</ContainerCard>
	);
}

const STATUS_STYLE: Record<string, string> = {
	PRESENT: "bg-emerald-500/10 text-emerald-600",
	ABSENT: "bg-rose-500/10 text-rose-600",
	LATE: "bg-amber-500/10 text-amber-600",
	EXCUSED: "bg-sky-500/10 text-sky-600",
};

/** Attendance summary and the latest marked days. */
export function StudentAttendance({ profileId }: { profileId: string }) {
	const { data, isLoading } = useQuery(
		orpc.attendance.getReport.queryOptions({ input: { studentId: profileId } }),
	);
	if (isLoading)
		return <p className="text-sm text-muted-foreground">Loading…</p>;
	const report = data?.data;
	if (!report || report.totalDays === 0)
		return (
			<Empty icon={Calendar} title="No attendance marked yet">
				It appears here once the class teacher takes attendance.
			</Empty>
		);
	const stats = [
		{ label: "Attendance", value: `${report.percentage}%` },
		{ label: "Present", value: report.presentDays },
		{ label: "Absent", value: report.absentDays },
		{ label: "Late", value: report.lateDays },
	];
	const recent = [...report.records]
		.sort((a, b) => +new Date(b.date) - +new Date(a.date))
		.slice(0, 15);
	return (
		<div className="grid gap-4">
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				{stats.map((s) => (
					<ContainerCard key={s.label} className="p-4">
						<p className="text-xs text-muted-foreground">{s.label}</p>
						<p className="mt-1 text-2xl font-bold">{s.value}</p>
					</ContainerCard>
				))}
			</div>
			<ContainerCard className="p-0">
				<p className="border-b px-5 py-3 text-sm font-semibold">
					Last {recent.length} of {report.totalDays} days
				</p>
				<ul className="divide-y">
					{recent.map((r) => (
						<li
							key={r.id}
							className="flex items-center justify-between gap-4 px-5 py-2.5 text-sm"
						>
							<span>{day(r.date)}</span>
							{r.remarks && (
								<span className="flex-1 truncate text-muted-foreground">
									{r.remarks}
								</span>
							)}
							<span
								className={cn(
									"rounded-full px-2.5 py-0.5 text-xs font-medium",
									STATUS_STYLE[r.status],
								)}
							>
								{r.status.charAt(0) + r.status.slice(1).toLowerCase()}
							</span>
						</li>
					))}
				</ul>
			</ContainerCard>
		</div>
	);
}

const INVOICE_LABEL: Record<string, string> = {
	UNPAID: "Unpaid",
	PARTIALLY_PAID: "Partly paid",
	PAID: "Paid",
	OVERDUE: "Overdue",
};

/** The student's invoices (school admins only: billing is admin-only). */
export function StudentFees({ profileId }: { profileId: string }) {
	const { data, isLoading } = useQuery(
		orpc.billing.listInvoices.queryOptions({ input: { studentId: profileId } }),
	);
	if (isLoading)
		return <p className="text-sm text-muted-foreground">Loading…</p>;
	const invoices = data?.data ?? [];
	if (invoices.length === 0)
		return (
			<Empty icon={CreditCard} title="No invoices yet">
				Create one from Billing & Fees → Invoices.
			</Empty>
		);
	const due = invoices.reduce((sum, i) => sum + (i.amount - i.paidAmount), 0);
	return (
		<div className="grid gap-4">
			<ContainerCard className="p-4">
				<p className="text-xs text-muted-foreground">Outstanding</p>
				<p className="mt-1 text-2xl font-bold">{formatMoney(due)}</p>
			</ContainerCard>
			<ContainerCard className="p-0">
				<ul className="divide-y">
					{invoices.map((i) => (
						<li key={i.id}>
							<Link
								href={`/dashboard/billing/invoices/${i.id}`}
								className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-muted/40"
							>
								<span className="font-medium">{i.invoiceNumber}</span>
								<span className="text-muted-foreground">
									Due {day(i.dueDate)}
								</span>
								<span>
									{formatMoney(i.paidAmount)} / {formatMoney(i.amount)}
								</span>
								<Badge
									variant={i.status === "OVERDUE" ? "destructive" : "secondary"}
								>
									{INVOICE_LABEL[i.status]}
								</Badge>
							</Link>
						</li>
					))}
				</ul>
			</ContainerCard>
		</div>
	);
}
