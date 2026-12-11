"use client";

import { Eye, MoreHorizontal, Pencil, Trash } from "lucide-react";
import Link from "next/link";
import type { FC } from "react";
import { BaseButton } from "@/components/base/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useStudentDelete } from "../hooks/useStudentDelete";

interface StudentRowActionsProps {
	id: string;
	/** Edit and delete are for school admins only. */
	canManage: boolean;
}

export const StudentRowActions: FC<StudentRowActionsProps> = ({
	id,
	canManage,
}) => {
	const { handleDelete } = useStudentDelete(id);

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<BaseButton
						variant="ghost"
						size="icon"
						aria-label="Student actions"
					/>
				}
			>
				<MoreHorizontal className="size-4" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem render={<Link href={`/dashboard/students/${id}`} />}>
					<Eye />
					View profile
				</DropdownMenuItem>
				{canManage && (
					<>
						<DropdownMenuItem
							render={<Link href={`/dashboard/students/${id}/edit`} />}
						>
							<Pencil />
							Edit
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem variant="destructive" onClick={handleDelete}>
							<Trash />
							Delete
						</DropdownMenuItem>
					</>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
};
