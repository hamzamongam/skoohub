"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { orpc } from "@/server/orpc/client";
import {
	CreateUserSchema,
	type TCreatableRole,
	type TCreateUser,
} from "../../domain/user.schema";

/**
 * Add-user form (super admins). With `schoolId` the account is that
 * school's admin. The person gets an email to set their password.
 */
export function useCreateUserForm(
	options: { schoolId?: string; onSuccess?: () => void } = {},
) {
	const queryClient = useQueryClient();
	const [form] = useBaseForm({
		schema: CreateUserSchema,
		defaultValues: {
			name: "",
			email: "",
			role: (options.schoolId ? "schoolAdmin" : "user") as TCreatableRole,
			schoolId: options.schoolId,
		},
	});

	const { mutate, isPending } = useOrpcMutation(
		orpc.user.create.mutationOptions({
			onSuccess: (res) => {
				// The account exists either way; warn if the email didn't go out.
				if (res.data.invited) toast.success(res.message);
				else toast.warning(res.message);
				queryClient.invalidateQueries({ queryKey: orpc.user.key() });
				queryClient.invalidateQueries({ queryKey: orpc.school.key() });
				options.onSuccess?.();
			},
		}),
		{ successAlert: false },
	);

	const handleSubmit = (values: TCreateUser) => mutate(values);
	return { form, handleSubmit, isPending };
}
