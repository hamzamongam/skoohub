"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { createDataTableColumnHelper } from "@/components/base/server-datatable";
import { UserAvatar } from "@/components/common/UserAvatar";
import { formatTimestampDate } from "@/lib/dates";
import type { TManagedSchool } from "../../domain/school.schema";
import { OnboardingStatusBadge } from "./OnboardingStatusBadge";

const columnHelper = createDataTableColumnHelper<TManagedSchool>();

const detailHref = (school: TManagedSchool) =>
	`/dashboard/schools/${school.id}`;

/** Column definitions for the platform school table. */
export function getSchoolColumns() {
	return [
		columnHelper.accessor("name", {
			header: "School",
			cell: ({ row }) => (
				<Link
					href={detailHref(row.original)}
					className="group flex items-center gap-3"
				>
					<UserAvatar name={row.original.name} className="size-9 rounded-xl" />
					<span className="min-w-0">
						<span className="block truncate font-semibold group-hover:text-primary">
							{row.original.name}
						</span>
						<span className="block truncate text-xs text-muted-foreground">
							{row.original.slug}
						</span>
					</span>
				</Link>
			),
		}),
		columnHelper.accessor("onboardingStatus", {
			header: "Status",
			cell: ({ row }) => (
				<OnboardingStatusBadge status={row.original.onboardingStatus} />
			),
		}),
		columnHelper.accessor("userCount", {
			header: "Users",
			cell: ({ row }) => (
				<span className="text-sm tabular-nums">{row.original.userCount}</span>
			),
		}),
		columnHelper.accessor("classCount", {
			header: "Classes",
			cell: ({ row }) => (
				<span className="text-sm tabular-nums">{row.original.classCount}</span>
			),
		}),
		columnHelper.accessor("createdAt", {
			header: "Created",
			cell: ({ row }) => (
				<span className="text-sm">
					{formatTimestampDate(row.original.createdAt)}
				</span>
			),
		}),
		columnHelper.display({
			id: "actions",
			header: "",
			cell: ({ row }) => (
				<Link
					href={detailHref(row.original)}
					aria-label={`Open ${row.original.name}`}
					className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
				>
					<ChevronRight className="size-4" />
				</Link>
			),
		}),
	];
}
