"use client";

import { useQueryClient } from "@tanstack/react-query";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { orpc } from "@/server/orpc/client";
import {
	type TSchoolDetail,
	type TUpdateSchool,
	UpdateSchoolSchema,
} from "../../domain/school.schema";

/** Edit form for a school's profile and onboarding status (super admins). */
export function useEditSchoolForm(
	school: TSchoolDetail,
	onSuccess?: () => void,
) {
	const queryClient = useQueryClient();
	const [form] = useBaseForm({
		schema: UpdateSchoolSchema,
		defaultValues: {
			id: school.id,
			name: school.name,
			address: school.address ?? "",
			website: school.website ?? "",
			onboardingStatus: school.onboardingStatus,
		},
	});

	const { mutate, isPending } = useOrpcMutation(
		orpc.school.update.mutationOptions({
			onSuccess: (res) => {
				queryClient.setQueryData(
					orpc.school.getDetail.queryKey({ input: { id: school.id } }),
					res,
				);
				// Lists and totals show the name and status too.
				queryClient.invalidateQueries({ queryKey: orpc.school.key() });
				onSuccess?.();
			},
		}),
	);

	const handleSubmit = (values: TUpdateSchool) => mutate(values);

	return { form, handleSubmit, isPending };
}
