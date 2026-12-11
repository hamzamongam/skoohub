"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { SubmitHandler } from "react-hook-form";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { orpc } from "@/server/orpc/client";
import { loginSchema, type TLoginSchema } from "../../domain/auth.schema";

export const useLoginForm = ({
	redirectUrl,
}: {
	redirectUrl?: string | null;
} = {}) => {
	const router = useRouter();
	const queryClient = useQueryClient();
	const { mutate: loginMutation, isPending } = useOrpcMutation(
		orpc.auth.login.mutationOptions({
			onSuccess: () => {
				// Drop any cached data from a previous account on this tab.
				queryClient.clear();
				// ?redirect= comes from the URL, so anyone can craft it: same-site only.
				// The dashboard layout sends new accounts on to school setup.
				router.replace(safeRedirectPath(redirectUrl, "/dashboard"));
				// Re-render server components with the new session cookie.
				router.refresh();
			},
		}),
		{
			successMessage: "Successfully signed in!",
		},
	);

	const [form] = useBaseForm({
		schema: loginSchema,
		defaultValues: {
			email: "",
			password: "",
		},
	});

	const handleSubmit: SubmitHandler<TLoginSchema> = (v) => {
		loginMutation(v);
	};

	return {
		form,
		handleSubmit,
		isPending,
	};
};
