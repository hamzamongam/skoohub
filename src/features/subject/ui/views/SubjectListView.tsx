"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { BaseButton } from "@/components/base/button";
import type { ClientColumnDef } from "@/components/base/datatable";
import { DataTable } from "@/components/base/datatable/DataTable";
import { PageLayout } from "@/components/layouts/page-layout";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { confirm } from "@/lib/confirm";
import { orpc } from "@/server/orpc/client";
import type { TSubject } from "../../domain/subject.schema";
import { SubjectFormModal } from "../widgets/SubjectFormModal";

/** The school's subjects (school admins): add, rename, delete unused. */
export function SubjectListView() {
	const queryClient = useQueryClient();
	const { data, isLoading } = useQuery(orpc.subject.list.queryOptions());
	// undefined: closed; null: adding; a subject: renaming it.
	const [editing, setEditing] = useState<TSubject | null | undefined>();
	const { mutateAsync: remove } = useOrpcMutation(
		orpc.subject.delete.mutationOptions({
			onSettled: () => {
				queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
				queryClient.invalidateQueries({ queryKey: orpc.exam.key() });
			},
		}),
	);

	const columns = useMemo<ClientColumnDef<TSubject>[]>(
		() => [
			{ accessorKey: "name", header: "Subject" },
			{ accessorKey: "classCount", header: "Class assignments" },
			{ accessorKey: "examCount", header: "Exams" },
			{
				id: "actions",
				header: "",
				cell: ({ row }) => {
					const subject = row.original;
					const inUse = subject.classCount + subject.examCount > 0;
					return (
						<DropdownMenu>
							<DropdownMenuTrigger
								render={
									<button
										type="button"
										aria-label={`Actions for ${subject.name}`}
										className="flex size-8 items-center justify-center rounded-lg hover:bg-muted"
									/>
								}
							>
								<MoreHorizontal className="size-4" />
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-44">
								<DropdownMenuItem onClick={() => setEditing(subject)}>
									<Pencil />
									Rename
								</DropdownMenuItem>
								<DropdownMenuItem
									variant="destructive"
									// Deleting would remove its class assignments and exam scores.
									disabled={inUse}
									title={inUse ? "In use by classes or exams" : undefined}
									onClick={() =>
										confirm({
											title: "Delete subject",
											description: `Delete "${subject.name}"?`,
											confirmText: "Delete",
											variant: "destructive",
											onConfirm: async () => {
												await remove({ id: subject.id });
											},
										})
									}
								>
									<Trash2 />
									Delete
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					);
				},
			},
		],
		[remove],
	);

	return (
		<PageLayout
			title="Subjects"
			subtitle="Subjects taught at your school. Subjects in use by classes or exams can be renamed but not deleted."
			actions={
				<BaseButton
					type="button"
					className="h-10"
					leftIcon={<Plus className="size-4" />}
					onClick={() => setEditing(null)}
				>
					Add subject
				</BaseButton>
			}
		>
			<DataTable
				columns={columns}
				data={data?.data ?? []}
				isLoading={isLoading}
				searchKey="name"
				searchPlaceholder="Search subjects…"
			/>
			<SubjectFormModal
				open={editing !== undefined}
				subject={editing ?? undefined}
				onClose={() => setEditing(undefined)}
			/>
		</PageLayout>
	);
}
