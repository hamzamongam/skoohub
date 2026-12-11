"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { confirm } from "@/lib/confirm";
import { orpc } from "@/server/orpc/client";
import type { TClassAssignment } from "../../domain/class.schema";

/** Who teaches what in one class, and the admin's changes to it. */
export function useClassAssignments(classId: string) {
	const queryClient = useQueryClient();
	const query = useQuery(
		orpc.class.listAssignments.queryOptions({ input: { classId } }),
	);

	// Each change returns the class's updated list; also refresh the counts
	// shown on the Subjects and Staff pages.
	const refresh = (data: TClassAssignment[]) => {
		queryClient.setQueryData(
			orpc.class.listAssignments.queryKey({ input: { classId } }),
			(old) => (old ? { ...old, data } : old),
		);
		queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
		queryClient.invalidateQueries({ queryKey: orpc.teacher.key() });
	};

	const { mutate: assign, isPending: isAssigning } = useOrpcMutation(
		orpc.class.assignSubject.mutationOptions({
			onSuccess: (res) => refresh(res.data),
		}),
	);
	const { mutateAsync: unassign } = useOrpcMutation(
		orpc.class.unassignSubject.mutationOptions({
			onSuccess: (res) => refresh(res.data),
		}),
	);

	const remove = (row: TClassAssignment) =>
		confirm({
			title: "Remove subject",
			description: `Remove ${row.subjectName} from this class? ${row.teacherName} will no longer see it. Marks already entered are kept.`,
			confirmText: "Remove",
			onConfirm: async () => {
				await unassign({ classId, subjectId: row.subjectId });
			},
		});

	return {
		assignments: query.data?.data ?? [],
		isLoading: query.isLoading,
		assign: (subjectId: string, teacherId: string) =>
			assign({ classId, subjectId, teacherId }),
		isAssigning,
		remove,
	};
}
