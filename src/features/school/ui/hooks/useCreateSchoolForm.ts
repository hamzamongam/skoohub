"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { orpc } from "@/server/orpc/client";
import {
	CreateSchoolSchema,
	type TCreateSchool,
} from "../../domain/school.schema";

/** Add-school form (super admins): the school and its first admin. */
export function useCreateSchoolForm(onSuccess?: () => void) {
	const queryClient = useQueryClient();
	const router = useRouter();
	const [form] = useBaseForm({
		schema: CreateSchoolSchema,
		defaultValues: {
			name: "",
			address: "",
			website: "",
			adminName: "",
			adminEmail: "",
		},
	});

	const { mutate, isPending } = useOrpcMutation(
		orpc.school.create.mutationOptions({
			onSuccess: (res) => {
				// The school exists either way; warn if the email didn't go out.
				if (res.data.invited) toast.success(res.message);
				else toast.warning(res.message);
				queryClient.invalidateQueries({ queryKey: orpc.school.key() });
				queryClient.invalidateQueries({ queryKey: orpc.user.key() });
				onSuccess?.();
				router.push(`/dashboard/schools/${res.data.school.id}`);
			},
		}),
		{ successAlert: false },
	);

	const handleSubmit = (values: TCreateSchool) => mutate(values);
	return { form, handleSubmit, isPending };
}
