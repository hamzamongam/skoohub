"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { confirm } from "@/lib/confirm";
import {
	updatePaginatedCacheItem,
	updateQueriesByPrefix,
} from "@/lib/query-cache";
import { orpc } from "@/server/orpc/client";
import type {
	TBanUser,
	TCreatableRole,
	TManagedUser,
} from "../../domain/user.schema";

/**
 * Role changes, bans and sign-outs for the user table. Callbacks are stable
 * (TanStack Query keeps mutate functions stable), so memoized columns hold.
 */
export function useUserActions() {
	const queryClient = useQueryClient();
	const refresh = useCallback(() => {
		queryClient.invalidateQueries({ queryKey: orpc.user.key() });
		// School pages show member counts by role.
		queryClient.invalidateQueries({ queryKey: orpc.school.getDetail.key() });
	}, [queryClient]);
	const replaceRow = useCallback(
		(res: { data: TManagedUser }) =>
			updateQueriesByPrefix(
				queryClient,
				orpc.user.list.key(),
				updatePaginatedCacheItem(res.data),
			),
		[queryClient],
	);

	const { mutate: setRole } = useOrpcMutation(
		orpc.user.setRole.mutationOptions({
			onSuccess: replaceRow,
			onSettled: refresh,
		}),
	);
	const ban = useOrpcMutation(
		orpc.user.ban.mutationOptions({
			onSuccess: replaceRow,
			onSettled: refresh,
		}),
	);
	const { mutateAsync: unban } = useOrpcMutation(
		orpc.user.unban.mutationOptions({
			onSuccess: replaceRow,
			onSettled: refresh,
		}),
	);
	const { mutateAsync: revokeSessions } = useOrpcMutation(
		orpc.user.revokeSessions.mutationOptions(),
	);

	const { mutateAsync: resendInvite } = useOrpcMutation(
		orpc.user.resendInvite.mutationOptions(),
	);

	const changeRole = useCallback(
		(user: TManagedUser, role: TCreatableRole) => {
			if (role === user.role) return;
			confirm({
				title: "Change role",
				description: `Make ${user.name} a ${role}? They'll be signed out and see the new role when they sign in again.`,
				confirmText: "Change role",
				onConfirm: async () => {
					setRole({ id: user.id, role });
				},
			});
		},
		[setRole],
	);

	const unbanUser = useCallback(
		(user: TManagedUser) =>
			confirm({
				title: "Lift ban",
				description: `${user.name} will be able to sign in again.`,
				confirmText: "Lift ban",
				onConfirm: async () => {
					await unban({ id: user.id });
				},
			}),
		[unban],
	);

	const signOutUser = useCallback(
		(user: TManagedUser) =>
			confirm({
				title: "Sign out everywhere",
				description: `End all of ${user.name}'s sessions on every device?`,
				confirmText: "Sign out",
				onConfirm: async () => {
					await revokeSessions({ id: user.id });
				},
			}),
		[revokeSessions],
	);

	const resendInvitation = useCallback(
		(user: TManagedUser) =>
			confirm({
				title: "Resend invitation",
				description: `Email ${user.email} a new link to set their password?`,
				confirmText: "Send",
				onConfirm: async () => {
					await resendInvite({ id: user.id });
				},
			}),
		[resendInvite],
	);

	return {
		changeRole,
		resendInvitation,
		unbanUser,
		signOutUser,
		banUser: ban.mutateAsync as (input: TBanUser) => Promise<unknown>,
		isBanning: ban.isPending,
	};
}
