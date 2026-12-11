"use client";

import {
	Ban,
	LogOut,
	Mail,
	MoreHorizontal,
	ShieldCheck,
	UserCheck,
} from "lucide-react";
import Link from "next/link";
import { createDataTableColumnHelper } from "@/components/base/server-datatable";
import { UserAvatar } from "@/components/common/UserAvatar";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS } from "@/config/roles";
import { formatTimestampDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
	type Actor,
	banDenialReason,
	canManageUser,
	inviteDenialReason,
	roleDenialReason,
	unbanDenialReason,
} from "../../domain/user.policy";
import type { TCreatableRole, TManagedUser } from "../../domain/user.schema";
import { ROLE_STYLES, SETTABLE_ROLE_OPTIONS } from "./user-options";

const columnHelper = createDataTableColumnHelper<TManagedUser>();

export interface UserColumnActions {
	onChangeRole: (user: TManagedUser, role: TCreatableRole) => void;
	onBan: (user: TManagedUser) => void;
	onUnban: (user: TManagedUser) => void;
	onSignOut: (user: TManagedUser) => void;
	onResendInvite: (user: TManagedUser) => void;
}

/** Same shape the policy expects (school is nested in the row). */
const asTarget = (user: TManagedUser) => ({
	id: user.id,
	role: user.role,
	schoolId: user.school?.id ?? null,
});

function RoleCell({
	user,
	me,
	onChangeRole,
}: { user: TManagedUser; me: Actor } & Pick<
	UserColumnActions,
	"onChangeRole"
>) {
	const editable = canManageUser(me, asTarget(user));
	const badge = (
		<Badge
			variant="outline"
			className={cn(ROLE_STYLES[user.role], editable && "cursor-pointer")}
		>
			{ROLE_LABELS[user.role]}
		</Badge>
	);
	if (!editable) return badge;
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<button type="button" aria-label={`Change ${user.name}'s role`} />
				}
			>
				{badge}
			</DropdownMenuTrigger>
			<DropdownMenuContent align="start" className="w-48">
				{SETTABLE_ROLE_OPTIONS.map((option) => {
					// School roles need a school (user.policy.ts).
					const denial = roleDenialReason(asTarget(user), option.value);
					return (
						<DropdownMenuItem
							key={option.value}
							disabled={Boolean(denial) || option.value === user.role}
							title={denial ?? undefined}
							onClick={() => onChangeRole(user, option.value)}
						>
							{option.label}
						</DropdownMenuItem>
					);
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function StatusCell({ user }: { user: TManagedUser }) {
	if (!user.banned)
		return (
			<div className="flex flex-col gap-0.5">
				<Badge
					variant="outline"
					className="w-fit border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
				>
					Active
				</Badge>
				{!user.emailVerified && (
					<span className="text-xs text-muted-foreground">
						Email not verified
					</span>
				)}
			</div>
		);
	return (
		<div className="flex flex-col gap-0.5">
			<Badge
				variant="outline"
				className="w-fit border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
			>
				Banned
			</Badge>
			<span
				className="max-w-48 truncate text-xs text-muted-foreground"
				title={user.banReason ?? undefined}
			>
				{user.banExpires
					? `Until ${formatTimestampDate(user.banExpires)}`
					: "Permanent"}
				{user.banReason ? ` · ${user.banReason}` : ""}
			</span>
		</div>
	);
}

function ActionsCell({
	user,
	me,
	onBan,
	onUnban,
	onSignOut,
	onResendInvite,
}: { user: TManagedUser; me: Actor } & Omit<
	UserColumnActions,
	"onChangeRole"
>) {
	if (!canManageUser(me, asTarget(user)))
		return (
			<ShieldCheck
				className="ml-2 size-4 text-muted-foreground/50"
				aria-label="No actions"
			/>
		);
	const banDenial = banDenialReason(asTarget(user));
	const unbanDenial = unbanDenialReason(user);
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<button
						type="button"
						aria-label={`Actions for ${user.name}`}
						className="flex size-8 items-center justify-center rounded-lg hover:bg-muted"
					/>
				}
			>
				<MoreHorizontal className="size-4" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-48">
				{/* Base UI: labels must be inside a group. */}
				<DropdownMenuGroup>
					<DropdownMenuLabel>{user.name}</DropdownMenuLabel>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				{/* Only until they set a password (user.policy.ts). */}
				{!inviteDenialReason(user) && (
					<DropdownMenuItem onClick={() => onResendInvite(user)}>
						<Mail />
						Resend invitation
					</DropdownMenuItem>
				)}
				<DropdownMenuItem onClick={() => onSignOut(user)}>
					<LogOut />
					Sign out everywhere
				</DropdownMenuItem>
				{user.banned ? (
					<DropdownMenuItem
						disabled={Boolean(unbanDenial)}
						title={unbanDenial ?? undefined}
						onClick={() => onUnban(user)}
					>
						<UserCheck />
						Lift ban
					</DropdownMenuItem>
				) : (
					<DropdownMenuItem
						variant="destructive"
						disabled={Boolean(banDenial)}
						title={banDenial ?? undefined}
						onClick={() => onBan(user)}
					>
						<Ban />
						Ban
					</DropdownMenuItem>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/**
 * Column definitions for the user table. `me` decides which controls show
 * (rules in user.policy.ts). Keep the callbacks stable (useCallback).
 * `showSchool` is off on a school's own page.
 */
export function getUserColumns({
	me,
	showSchool = true,
	...actions
}: { me: Actor; showSchool?: boolean } & UserColumnActions) {
	return [
		columnHelper.accessor("name", {
			header: "User",
			cell: ({ row }) => (
				<div className="flex items-center gap-3">
					<UserAvatar name={row.original.name} className="size-9" />
					<div className="min-w-0">
						<p className="truncate font-semibold">
							{row.original.name}
							{row.original.id === me.id && (
								<span className="ml-1.5 text-xs font-normal text-muted-foreground">
									(you)
								</span>
							)}
						</p>
						<p className="truncate text-xs text-muted-foreground">
							{row.original.email}
						</p>
					</div>
				</div>
			),
		}),
		...(showSchool
			? [
					columnHelper.accessor("school", {
						header: "School",
						cell: ({ row }) =>
							row.original.school ? (
								<Link
									href={`/dashboard/schools/${row.original.school.id}`}
									className="text-sm font-medium hover:text-primary hover:underline"
								>
									{row.original.school.name}
								</Link>
							) : (
								<span className="text-sm text-muted-foreground">—</span>
							),
					}),
				]
			: []),
		columnHelper.accessor("role", {
			header: "Role",
			cell: ({ row }) => (
				<RoleCell
					user={row.original}
					me={me}
					onChangeRole={actions.onChangeRole}
				/>
			),
		}),
		columnHelper.accessor("banned", {
			header: "Status",
			cell: ({ row }) => <StatusCell user={row.original} />,
		}),
		columnHelper.accessor("createdAt", {
			header: "Joined",
			cell: ({ row }) => (
				<span className="text-sm">
					{formatTimestampDate(row.original.createdAt)}
				</span>
			),
		}),
		columnHelper.display({
			id: "actions",
			header: "Actions",
			cell: ({ row }) => (
				<ActionsCell
					user={row.original}
					me={me}
					onBan={actions.onBan}
					onUnban={actions.onUnban}
					onSignOut={actions.onSignOut}
					onResendInvite={actions.onResendInvite}
				/>
			),
		}),
	];
}
