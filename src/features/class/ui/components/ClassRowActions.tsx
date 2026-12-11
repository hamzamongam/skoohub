"use client";

import { BookOpen, MoreHorizontal, Pencil, Trash } from "lucide-react";
import type { FC } from "react";
import { BaseButton } from "@/components/base/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useClassDelete } from "../hooks/useClassDelete";

interface ClassRowActionsProps {
	id: string;
	/** Edit and delete are for school admins only. */
	canManage: boolean;
	onClickEdit: () => void;
	onClickSubjects: () => void;
}

export const ClassRowActions: FC<ClassRowActionsProps> = ({
	id,
	canManage,
	onClickEdit,
	onClickSubjects,
}) => {
	const { handleDelete } = useClassDelete(id);

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<BaseButton variant="ghost" size="icon" aria-label="Class actions" />
				}
			>
				<MoreHorizontal className="size-4" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onClick={onClickSubjects}>
					<BookOpen />
					Subjects & teachers
				</DropdownMenuItem>
				{canManage && (
					<>
						<DropdownMenuItem onClick={onClickEdit}>
							<Pencil />
							Edit class
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem variant="destructive" onClick={handleDelete}>
							<Trash />
							Delete class
						</DropdownMenuItem>
					</>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
};
