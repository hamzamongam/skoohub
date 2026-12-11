"use client";

import { useMemo, useState } from "react";
import {
	ServerDataTable,
	type ServerDataTableProps,
} from "@/components/base/server-datatable";
import { useAuth } from "@/features/auth/ui/hooks/useAuth";
import type { TManagedUser } from "../../domain/user.schema";
import { useUserActions } from "../hooks/useUserActions";
import { BanUserModal } from "../widgets/BanUserModal";
import { getUserColumns } from "./user-columns";

type UserListTableProps = Omit<
	ServerDataTableProps<TManagedUser>,
	"columns"
> & {
	/** Hide the School column (e.g. on a school's own page). */
	showSchool?: boolean;
};

/** User table: role changes, ban/unban and sign-out (super admins). */
export function UserListTable({ showSchool, ...props }: UserListTableProps) {
	const { session } = useAuth();
	const {
		changeRole,
		unbanUser,
		signOutUser,
		resendInvitation,
		banUser,
		isBanning,
	} = useUserActions();
	const [banTarget, setBanTarget] = useState<TManagedUser | null>(null);

	const { id, role } = session.user;
	const columns = useMemo(
		() =>
			getUserColumns({
				me: { id, role },
				showSchool,
				onChangeRole: changeRole,
				onBan: setBanTarget,
				onUnban: unbanUser,
				onSignOut: signOutUser,
				onResendInvite: resendInvitation,
			}),
		[
			id,
			role,
			showSchool,
			changeRole,
			unbanUser,
			signOutUser,
			resendInvitation,
		],
	);

	return (
		<>
			<ServerDataTable {...props} columns={columns} />
			<BanUserModal
				user={banTarget}
				onClose={() => setBanTarget(null)}
				onBan={banUser}
				isPending={isBanning}
			/>
		</>
	);
}
