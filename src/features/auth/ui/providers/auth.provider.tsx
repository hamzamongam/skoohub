"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { confirm } from "@/lib/confirm";
import { orpc } from "@/server/orpc/client";
import type { AuthSession } from "../../domain/auth.schema";
import { AuthContext } from "./auth.context";

/**
 * Shares the session with client components. The server layout passes the
 * session as an unawaited promise so the page shell streams immediately.
 */
export function AuthProvider({
	sessionPromise,
	children,
}: {
	sessionPromise: Promise<AuthSession>;
	children: ReactNode;
}) {
	const router = useRouter();
	const queryClient = useQueryClient();
	const { mutateAsync: logout } = useOrpcMutation(
		orpc.auth.logout.mutationOptions({
			onSuccess: () => {
				// Cached lists belong to this account; the next sign-in must not see them.
				queryClient.clear();
				router.replace("/login");
				router.refresh();
			},
		}),
		{ successMessage: "Successfully logged out" },
	);

	const handleLogout = () =>
		confirm({
			title: "Logout",
			description: "Are you sure you want to logout?",
			onConfirm: async () => {
				await logout({});
			},
		});

	return (
		<AuthContext value={{ sessionPromise, handleLogout }}>
			{children}
		</AuthContext>
	);
}
