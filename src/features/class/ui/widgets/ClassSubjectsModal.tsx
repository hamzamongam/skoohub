"use client";

import { useQuery } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import { BaseSelect } from "@/components/base/select";
import { Badge } from "@/components/ui/badge";
import { TeacherSelect } from "@/features/teacher/ui/components/TeacherSelect";
import { orpc } from "@/server/orpc/client";
import type { ClassSchemaOutputType } from "../../domain/class.schema";
import { useClassAssignments } from "../hooks/useClassAssignments";

/**
 * Subjects taught in a class and their teachers. School admins change them;
 * teachers see the list read-only.
 */
export function ClassSubjectsModal({
	klass,
	canEdit,
	onClose,
}: {
	klass: ClassSchemaOutputType | null;
	canEdit: boolean;
	onClose: () => void;
}) {
	return (
		<BaseModal
			open={klass !== null}
			onOpenChange={(next) => !next && onClose()}
			title={
				klass ? `Subjects & teachers · ${klass.name}` : "Subjects & teachers"
			}
			className="sm:max-w-2xl"
		>
			{klass && <Assignments classId={klass.id} canEdit={canEdit} />}
		</BaseModal>
	);
}

function Assignments({
	classId,
	canEdit,
}: {
	classId: string;
	canEdit: boolean;
}) {
	const { assignments, isLoading, assign, isAssigning, remove } =
		useClassAssignments(classId);

	return (
		<div className="grid gap-4">
			{isLoading ? (
				<p className="text-sm text-muted-foreground">Loading…</p>
			) : assignments.length === 0 ? (
				<p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
					No subjects assigned yet.
					{canEdit && " Add one below so its teacher can enter marks."}
				</p>
			) : (
				<ul className="divide-y rounded-lg border">
					{assignments.map((row) => (
						<li
							key={row.subjectId}
							className="flex flex-wrap items-center gap-3 px-4 py-3"
						>
							<span className="min-w-32 flex-1 font-medium">
								{row.subjectName}
							</span>
							{canEdit ? (
								<div className="w-60">
									<TeacherSelect
										value={row.teacherId}
										onChange={(teacherId) =>
											teacherId !== row.teacherId &&
											assign(row.subjectId, teacherId)
										}
									/>
								</div>
							) : (
								<span className="text-sm">{row.teacherName}</span>
							)}
							{!row.teacherActive && (
								<Badge variant="destructive">Deactivated</Badge>
							)}
							{canEdit && (
								<BaseButton
									variant="ghost"
									size="icon"
									aria-label={`Remove ${row.subjectName}`}
									onClick={() => remove(row)}
								>
									<Trash2 className="size-4" />
								</BaseButton>
							)}
						</li>
					))}
				</ul>
			)}
			{canEdit && (
				<AddAssignment
					taken={assignments.map((a) => a.subjectId)}
					onAdd={assign}
					isPending={isAssigning}
				/>
			)}
		</div>
	);
}

function AddAssignment({
	taken,
	onAdd,
	isPending,
}: {
	taken: string[];
	onAdd: (subjectId: string, teacherId: string) => void;
	isPending: boolean;
}) {
	const { data } = useQuery(orpc.subject.list.queryOptions());
	const [subjectId, setSubjectId] = useState("");
	const [teacherId, setTeacherId] = useState("");
	const options = useMemo(
		() =>
			(data?.data ?? [])
				.filter((s) => !taken.includes(s.id))
				.map((s) => ({ value: s.id, label: s.name })),
		[data, taken],
	);

	if (data && data.data.length === 0)
		return (
			<p className="text-sm text-muted-foreground">
				Add subjects on the Subjects page first.
			</p>
		);

	return (
		<div className="grid gap-2 rounded-lg bg-muted/40 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
			<div className="grid gap-1.5">
				<span className="text-xs font-medium text-muted-foreground">
					Subject
				</span>
				<BaseSelect
					data={options}
					value={subjectId || undefined}
					onChange={setSubjectId}
					placeholder={
						options.length ? "Choose a subject" : "All subjects added"
					}
					disabled={options.length === 0}
				/>
			</div>
			<div className="grid gap-1.5">
				<span className="text-xs font-medium text-muted-foreground">
					Teacher
				</span>
				<TeacherSelect value={teacherId} onChange={setTeacherId} />
			</div>
			<BaseButton
				className="h-10"
				disabled={!subjectId || !teacherId}
				isLoading={isPending}
				onClick={() => {
					onAdd(subjectId, teacherId);
					setSubjectId("");
					setTeacherId("");
				}}
			>
				Add
			</BaseButton>
		</div>
	);
}
