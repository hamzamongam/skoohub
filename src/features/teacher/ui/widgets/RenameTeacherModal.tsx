"use client";

import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import { BaseInput } from "@/components/base/input";
import type { TTeacher } from "../../domain/teacher.schema";
import { useRenameTeacherForm } from "../hooks/useTeacherActions";

/** Dialog to correct a teacher's name. */
export function RenameTeacherModal({
	teacher,
	onClose,
}: {
	teacher: TTeacher | null;
	onClose: () => void;
}) {
	return (
		<BaseModal
			open={teacher !== null}
			onOpenChange={(next) => !next && onClose()}
			title="Edit name"
			className="sm:max-w-md"
		>
			{teacher && <RenameForm teacher={teacher} onDone={onClose} />}
		</BaseModal>
	);
}

function RenameForm({
	teacher,
	onDone,
}: {
	teacher: TTeacher;
	onDone: () => void;
}) {
	const { form, handleSubmit, isPending } = useRenameTeacherForm(
		teacher,
		onDone,
	);
	return (
		<BaseForm form={form} onSubmit={handleSubmit} className="grid gap-4">
			<BaseForm.Item
				control={form.control}
				name="name"
				label="Full name"
				required
			>
				<BaseInput placeholder="e.g. Anita Rao" />
			</BaseForm.Item>
			<p className="text-xs text-muted-foreground">{teacher.user.email}</p>
			<BaseButton type="submit" isLoading={isPending} className="h-10 w-full">
				Save
			</BaseButton>
		</BaseForm>
	);
}
