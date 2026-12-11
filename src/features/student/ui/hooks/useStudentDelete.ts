"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { confirm } from "@/lib/confirm";
import { orpc } from "@/server/orpc/client";

export const useStudentDelete = (id: string) => {
	const queryClient = useQueryClient();
	const { mutateAsync: deleteStudent } = useOrpcMutation(
		orpc.student.delete.mutationOptions({
			onSuccess: () => {
				const previousStudents = queryClient.getQueryData(
					orpc.student.list.queryKey(),
				);
				queryClient.setQueryData(orpc.student.list.queryKey(), (old: any) => {
					if (!old) return old;
					return {
						...old,
						data: old.data.filter(
							(student: { id: string }) => student.id !== id,
						),
					};
				});
				queryClient.invalidateQueries({
					queryKey: orpc.student.list.queryKey(),
				});
				return { previousStudents };
			},
		}),
		{
			successMessage: "Student deleted successfully",
		},
	);
	const handleDelete = () => {
		confirm({
			title: "Delete Student",
			description:
				"Are you sure you want to delete this student? This action cannot be undone.",
			confirmText: "Delete",
			variant: "destructive",
			onConfirm: async () => {
				await deleteStudent({ id });
			},
		});
	};

	return { handleDelete };
};

/** Deletes several students after one confirmation (school admins). */
export const useStudentBulkDelete = (onDone?: () => void) => {
	const queryClient = useQueryClient();
	const { mutateAsync: deleteStudent } = useOrpcMutation(
		orpc.student.delete.mutationOptions(),
		{ successAlert: false },
	);
	return (ids: string[]) =>
		confirm({
			title: `Delete ${ids.length} student${ids.length === 1 ? "" : "s"}`,
			description:
				"Their accounts, attendance, marks and invoices are deleted too. This can't be undone.",
			confirmText: "Delete",
			variant: "destructive",
			onConfirm: async () => {
				// One at a time through the normal endpoint, so each delete gets
				// the same school check as a single delete
				let deleted = 0;
				try {
					for (const id of ids) {
						await deleteStudent({ id });
						deleted++;
					}
					toast.success(
						`${deleted} student${deleted === 1 ? "" : "s"} deleted`,
					);
				} finally {
					queryClient.invalidateQueries({ queryKey: orpc.student.key() });
					onDone?.();
				}
			},
		});
};
