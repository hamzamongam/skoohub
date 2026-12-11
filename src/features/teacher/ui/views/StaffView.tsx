"use client";

import { useQuery } from "@tanstack/react-query";
import {
	KeyRound,
	Mail,
	MoreHorizontal,
	Pencil,
	UserCheck,
	UserX,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { ClientColumnDef } from "@/components/base/datatable";
import { DataTable } from "@/components/base/datatable/DataTable";
import { UserAvatar } from "@/components/common/UserAvatar";
import { PageLayout } from "@/components/layouts/page-layout";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { orpc } from "@/server/orpc/client";
import type { TTeacher } from "../../domain/teacher.schema";
import { useTeacherActions } from "../hooks/useTeacherActions";
import { AddTeacherModal } from "../widgets/AddTeacherModal";
import { RenameTeacherModal } from "../widgets/RenameTeacherModal";
import { SetTeacherPasswordModal } from "../widgets/SetTeacherPasswordModal";

function StatusBadge({ teacher }: { teacher: TTeacher }) {
	if (!teacher.isActive)
		return (
			<Badge
				variant="outline"
				className="border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
			>
				Deactivated
			</Badge>
		);
	if (!teacher.user.emailVerified)
		return (
			<Badge
				variant="outline"
				className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
			>
				Invitation pending
			</Badge>
		);
	return (
		<Badge
			variant="outline"
			className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
		>
			Active
		</Badge>
	);
}

/** The school's teachers (school admins): add, resend invite, deactivate. */
export function StaffView() {
	const { data, isLoading } = useQuery(orpc.teacher.list.queryOptions());
	const { sendPasswordLink, toggleActive } = useTeacherActions();
	const [passwordFor, setPasswordFor] = useState<TTeacher | null>(null);
	const [renaming, setRenaming] = useState<TTeacher | null>(null);

	const columns = useMemo<ClientColumnDef<TTeacher>[]>(
		() => [
			{
				id: "name",
				accessorFn: (t) => `${t.user.name} ${t.user.email}`,
				header: "Teacher",
				cell: ({ row }) => (
					<div className="flex items-center gap-3">
						<UserAvatar name={row.original.user.name} className="size-9" />
						<div className="min-w-0">
							<p className="truncate font-semibold">{row.original.user.name}</p>
							<p className="truncate text-xs text-muted-foreground">
								{row.original.user.email}
							</p>
						</div>
					</div>
				),
			},
			{
				id: "status",
				header: "Status",
				cell: ({ row }) => <StatusBadge teacher={row.original} />,
			},
			{
				id: "classTeacherOf",
				header: "Class teacher of",
				cell: ({ row }) => row.original.classTeacherOf?.name ?? "—",
			},
			{
				id: "subjects",
				header: "Subject assignments",
				cell: ({ row }) => row.original.subjectCount,
			},
			{
				id: "actions",
				header: "",
				cell: ({ row }) => {
					const teacher = row.original;
					return (
						<DropdownMenu>
							<DropdownMenuTrigger
								render={
									<button
										type="button"
										aria-label={`Actions for ${teacher.user.name}`}
										className="flex size-8 items-center justify-center rounded-lg hover:bg-muted"
									/>
								}
							>
								<MoreHorizontal className="size-4" />
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-52">
								<DropdownMenuItem onClick={() => setRenaming(teacher)}>
									<Pencil />
									Edit name
								</DropdownMenuItem>
								{/* Password actions need an active account. */}
								{teacher.isActive && (
									<>
										<DropdownMenuItem onClick={() => sendPasswordLink(teacher)}>
											<Mail />
											{teacher.user.emailVerified
												? "Send password reset link"
												: "Resend invitation"}
										</DropdownMenuItem>
										<DropdownMenuItem onClick={() => setPasswordFor(teacher)}>
											<KeyRound />
											Set new password
										</DropdownMenuItem>
										<DropdownMenuSeparator />
									</>
								)}
								<DropdownMenuItem
									variant={teacher.isActive ? "destructive" : "default"}
									onClick={() => toggleActive(teacher)}
								>
									{teacher.isActive ? <UserX /> : <UserCheck />}
									{teacher.isActive ? "Deactivate" : "Reactivate"}
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					);
				},
			},
		],
		[sendPasswordLink, toggleActive],
	);

	return (
		<PageLayout
			title="Staff"
			subtitle="Your school's teachers. New teachers get an email to set their password."
			actions={<AddTeacherModal />}
		>
			<DataTable
				columns={columns}
				data={data?.data ?? []}
				isLoading={isLoading}
				searchKey="name"
				searchPlaceholder="Search name or email…"
			/>
			<RenameTeacherModal
				teacher={renaming}
				onClose={() => setRenaming(null)}
			/>
			<SetTeacherPasswordModal
				teacher={passwordFor}
				onClose={() => setPasswordFor(null)}
			/>
		</PageLayout>
	);
}
