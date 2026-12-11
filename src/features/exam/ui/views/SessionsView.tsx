"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { BaseButton } from "@/components/base/button";
import type { ClientColumnDef } from "@/components/base/datatable";
import { DataTable } from "@/components/base/datatable/DataTable";
import { PageLayout } from "@/components/layouts/page-layout";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { formatTimestampDate } from "@/lib/dates";
import { orpc } from "@/server/orpc/client";
import type { AcademicYearResponse } from "../../domain/exam.schema";
import {
	AcademicYearFormModal,
	GRADING_OPTIONS,
} from "../widgets/AcademicYearFormModal";

const gradingLabel = (value: string) =>
	GRADING_OPTIONS.find((o) => o.value === value)?.label ?? value;

/** Academic years ("sessions"): add, edit, choose the current one. */
export function SessionsView() {
	const queryClient = useQueryClient();
	const { data, isLoading } = useQuery(
		orpc.exam.listAcademicYears.queryOptions(),
	);
	// undefined: closed; null: adding; a year: editing it.
	const [editing, setEditing] = useState<
		AcademicYearResponse | null | undefined
	>();
	const { mutate: update } = useOrpcMutation(
		orpc.exam.updateAcademicYear.mutationOptions({
			onSettled: () => {
				queryClient.invalidateQueries({ queryKey: orpc.exam.key() });
				queryClient.invalidateQueries({ queryKey: orpc.billing.key() });
			},
		}),
	);

	const columns = useMemo<ClientColumnDef<AcademicYearResponse>[]>(
		() => [
			{
				accessorKey: "name",
				header: "Session",
				cell: ({ row }) => (
					<div className="flex items-center gap-2">
						<span className="font-semibold">{row.original.name}</span>
						{row.original.isActive && (
							<Badge
								variant="outline"
								className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
							>
								Current
							</Badge>
						)}
					</div>
				),
			},
			{
				id: "dates",
				header: "Dates",
				cell: ({ row }) =>
					`${formatTimestampDate(String(row.original.startDate))} – ${formatTimestampDate(String(row.original.endDate))}`,
			},
			{
				id: "grading",
				header: "Grading",
				cell: ({ row }) => gradingLabel(row.original.gradingSystem),
			},
			{
				id: "actions",
				header: "",
				cell: ({ row }) => (
					<DropdownMenu>
						<DropdownMenuTrigger
							render={
								<button
									type="button"
									aria-label={`Actions for ${row.original.name}`}
									className="flex size-8 items-center justify-center rounded-lg hover:bg-muted"
								/>
							}
						>
							<MoreHorizontal className="size-4" />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="w-48">
							<DropdownMenuItem onClick={() => setEditing(row.original)}>
								<Pencil />
								Edit
							</DropdownMenuItem>
							{!row.original.isActive && (
								<DropdownMenuItem
									onClick={() =>
										update({ id: row.original.id, isActive: true })
									}
								>
									<CheckCircle2 />
									Make current
								</DropdownMenuItem>
							)}
						</DropdownMenuContent>
					</DropdownMenu>
				),
			},
		],
		[update],
	);

	return (
		<PageLayout
			title="Sessions"
			subtitle="Academic years. Exams and invoices belong to a session; one is current."
			actions={
				<BaseButton
					type="button"
					className="h-10"
					leftIcon={<Plus className="size-4" />}
					onClick={() => setEditing(null)}
				>
					Add session
				</BaseButton>
			}
		>
			<DataTable
				columns={columns}
				data={data?.data ?? []}
				isLoading={isLoading}
			/>
			<AcademicYearFormModal
				open={editing !== undefined}
				year={editing ?? undefined}
				onClose={() => setEditing(undefined)}
			/>
		</PageLayout>
	);
}
