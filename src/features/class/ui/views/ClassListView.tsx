"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { BaseButton } from "@/components/base/button";
import type { ClientColumnDef } from "@/components/base/datatable";
import { DataTable } from "@/components/base/datatable/DataTable";
import { PageLayout } from "@/components/layouts/page-layout";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { useHasRole } from "@/features/auth/ui/hooks/useHasRole";
import { orpc } from "@/server/orpc/client";
import type { ClassSchemaOutputType } from "../../domain/class.schema";
import { ClassRowActions } from "../components/ClassRowActions";
import { AddClassModal } from "../widgets/AddClassModal";
import { ClassSubjectsModal } from "../widgets/ClassSubjectsModal";

export const ClassListView = () => {
	const { data: classes, isLoading } = useQuery(orpc.class.list.queryOptions());
	const isAdmin = useHasRole(SCHOOL_ADMIN_ROLES);
	const [isOpen, setIsOpen] = useState(false);
	const [subjectsFor, setSubjectsFor] = useState<ClassSchemaOutputType | null>(
		null,
	);
	const [selectedClass, setSelectedClass] = useState<
		ClassSchemaOutputType | undefined
	>(undefined);

	const handleEdit = (cls: ClassSchemaOutputType) => {
		setSelectedClass(cls);
		setIsOpen(true);
	};

	const handleAdd = () => {
		setSelectedClass(undefined);
		setIsOpen(true);
	};

	const handleClose = () => {
		setIsOpen(false);
		setSelectedClass(undefined);
	};

	const columns: ClientColumnDef<ClassSchemaOutputType>[] = [
		{
			accessorKey: "name",
			header: "Name",
		},
		{
			accessorKey: "grade",
			header: "Grade",
		},
		{
			accessorKey: "section",
			header: "Section",
		},
		{
			accessorKey: "medium",
			header: "Medium",
		},
		{
			accessorKey: "classTeacherName",
			header: "Class Teacher",
			cell: ({ row }) =>
				row.original.classTeacherName || (
					<span className="text-muted-foreground">Not assigned</span>
				),
		},
		{
			accessorKey: "totalStudents",
			header: "Students",
		},
		{
			id: "actions",
			cell: ({ row }) => (
				<ClassRowActions
					id={row.original.id}
					canManage={isAdmin}
					onClickEdit={() => handleEdit(row.original)}
					onClickSubjects={() => setSubjectsFor(row.original)}
				/>
			),
		},
	];

	return (
		<PageLayout
			title={isAdmin ? "Classes" : "My classes"}
			subtitle={
				isAdmin
					? "Manage your school's class directory and records"
					: "Classes you're class teacher of or teach a subject in"
			}
			actions={
				isAdmin && (
					<BaseButton
						leftIcon={<Plus className="size-3.5" />}
						onClick={handleAdd}
						type="button"
						className="flex h-10 items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-xs font-bold text-background transition-all hover:scale-[1.02] active:scale-[0.98]"
					>
						Add Class
					</BaseButton>
				)
			}
		>
			<DataTable
				columns={columns}
				data={classes?.data || []}
				isLoading={isLoading}
			/>

			<ClassSubjectsModal
				klass={subjectsFor}
				canEdit={isAdmin}
				onClose={() => setSubjectsFor(null)}
			/>

			{isOpen && (
				<AddClassModal
					open={isOpen}
					onOpenChange={(val) => setIsOpen(val ?? false)}
					classData={selectedClass}
					classId={selectedClass?.id}
					onSuccess={handleClose}
				/>
			)}
		</PageLayout>
	);
};
