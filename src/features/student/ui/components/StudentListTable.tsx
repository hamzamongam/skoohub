"use client";

import type { FC } from "react";
import { DataTable } from "@/components/base/datatable";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { useHasRole } from "@/features/auth/ui/hooks/useHasRole";
import type { StudentSchemaOutputType } from "../../domain/student.schema";
import { useStudentBulkDelete } from "../hooks/useStudentDelete";
import { getStudentColumns } from "./student-columns";

interface StudentListTableProps {
	data: StudentSchemaOutputType[];
	isLoading: boolean;
}

export const StudentListTable: FC<StudentListTableProps> = ({
	data,
	isLoading,
}) => {
	const canManage = useHasRole(SCHOOL_ADMIN_ROLES);
	const columns = getStudentColumns(canManage);
	const bulkDelete = useStudentBulkDelete();

	return (
		<DataTable
			columns={columns}
			data={data}
			searchKey="name"
			searchPlaceholder="Search by student name..."
			isLoading={isLoading}
			onBulkDelete={canManage ? bulkDelete : undefined}
		/>
	);
};
