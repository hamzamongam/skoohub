"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";
import { z } from "zod";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { confirm } from "@/lib/confirm";
import { orpc } from "@/server/orpc/client";
import {
	CreateTeacherSchema,
	RenameTeacherSchema,
	SetTeacherPasswordSchema,
	type TCreateTeacher,
	type TRenameTeacher,
	type TTeacher,
} from "../../domain/teacher.schema";

/** The API's rules plus a matching confirmation field. */
const SetPasswordFormSchema = SetTeacherPasswordSchema.extend({
	confirm: z.string(),
}).refine((v) => v.password === v.confirm, {
	message: "Passwords don't match",
	path: ["confirm"],
});
type TSetPasswordForm = z.infer<typeof SetPasswordFormSchema>;

/** Add-teacher form: creates the account and emails an invitation. */
export function useAddTeacherForm(onSuccess?: () => void) {
	const queryClient = useQueryClient();
	const [form] = useBaseForm({
		schema: CreateTeacherSchema,
		defaultValues: { name: "", email: "" },
	});
	const { mutate, isPending } = useOrpcMutation(
		orpc.teacher.create.mutationOptions({
			onSuccess: (res) => {
				// The account exists either way; warn if the email didn't go out.
				if (res.data.invited) toast.success(res.message);
				else toast.warning(res.message);
				queryClient.invalidateQueries({ queryKey: orpc.teacher.key() });
				onSuccess?.();
			},
		}),
		{ successAlert: false },
	);
	return {
		form,
		isPending,
		handleSubmit: (values: TCreateTeacher) => mutate(values),
	};
}

/** Set-password form: the admin picks a new password for a teacher. */
export function useSetTeacherPasswordForm(
	teacherId: string,
	onSuccess?: () => void,
) {
	const queryClient = useQueryClient();
	const [form] = useBaseForm({
		schema: SetPasswordFormSchema,
		defaultValues: { id: teacherId, password: "", confirm: "" },
	});
	const { mutate, isPending } = useOrpcMutation(
		orpc.teacher.setPassword.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: orpc.teacher.key() });
				onSuccess?.();
			},
		}),
	);
	return {
		form,
		isPending,
		handleSubmit: ({ id, password }: TSetPasswordForm) =>
			mutate({ id, password }),
	};
}

/** Rename form for a teacher. */
export function useRenameTeacherForm(
	teacher: TTeacher,
	onSuccess?: () => void,
) {
	const queryClient = useQueryClient();
	const [form] = useBaseForm({
		schema: RenameTeacherSchema,
		defaultValues: { id: teacher.id, name: teacher.user.name },
	});
	const { mutate, isPending } = useOrpcMutation(
		orpc.teacher.rename.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: orpc.teacher.key() });
				// Class lists show class teachers' names
				queryClient.invalidateQueries({ queryKey: orpc.class.key() });
				onSuccess?.();
			},
		}),
	);
	return { form, isPending, handleSubmit: (v: TRenameTeacher) => mutate(v) };
}

/** Row actions on the Staff page: password link, (de)activate. */
export function useTeacherActions() {
	const queryClient = useQueryClient();
	const refresh = () =>
		queryClient.invalidateQueries({ queryKey: orpc.teacher.key() });
	const { mutateAsync: sendLink } = useOrpcMutation(
		orpc.teacher.sendPasswordLink.mutationOptions(),
	);
	const { mutateAsync: setActive } = useOrpcMutation(
		orpc.teacher.setActive.mutationOptions({ onSettled: refresh }),
	);

	/** Invitation before they've accepted it, password reset link after. */
	const sendPasswordLink = useCallback(
		(teacher: TTeacher) => {
			const invite = !teacher.user.emailVerified;
			confirm({
				title: invite ? "Resend invitation" : "Send password reset link",
				description: invite
					? `Email ${teacher.user.email} a new link to set their password?`
					: `Email ${teacher.user.email} a link to choose a new password? Their current password keeps working until they do.`,
				confirmText: "Send",
				onConfirm: async () => {
					await sendLink({ id: teacher.id });
				},
			});
		},
		[sendLink],
	);

	const toggleActive = useCallback(
		(teacher: TTeacher) =>
			confirm(
				teacher.isActive
					? {
							title: "Deactivate teacher",
							description: `${teacher.user.name} will be signed out and can't sign in until reactivated. Their classes and scores stay.`,
							confirmText: "Deactivate",
							variant: "destructive",
							onConfirm: async () => {
								await setActive({ id: teacher.id, isActive: false });
							},
						}
					: {
							title: "Reactivate teacher",
							description: `${teacher.user.name} will be able to sign in again.`,
							confirmText: "Reactivate",
							onConfirm: async () => {
								await setActive({ id: teacher.id, isActive: true });
							},
						},
			),
		[setActive],
	);

	return { sendPasswordLink, toggleActive };
}
