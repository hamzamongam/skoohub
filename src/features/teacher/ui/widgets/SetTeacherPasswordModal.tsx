"use client";

import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import InputPassword from "@/components/base/InputPassword";
import type { TTeacher } from "../../domain/teacher.schema";
import { useSetTeacherPasswordForm } from "../hooks/useTeacherActions";

/** Dialog for the school admin to set a teacher's password. */
export function SetTeacherPasswordModal({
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
			title={teacher ? `Set password for ${teacher.user.name}` : "Set password"}
			className="sm:max-w-md"
		>
			{/* Mounted only while open, so the fields always start empty. */}
			{teacher && <SetPasswordForm teacher={teacher} onDone={onClose} />}
		</BaseModal>
	);
}

function SetPasswordForm({
	teacher,
	onDone,
}: {
	teacher: TTeacher;
	onDone: () => void;
}) {
	const { form, handleSubmit, isPending } = useSetTeacherPasswordForm(
		teacher.id,
		onDone,
	);
	return (
		<BaseForm form={form} onSubmit={handleSubmit} className="grid gap-4">
			<BaseForm.Item
				control={form.control}
				name="password"
				label="New password"
				required
			>
				<InputPassword
					placeholder="At least 8 characters"
					autoComplete="new-password"
				/>
			</BaseForm.Item>
			<BaseForm.Item
				control={form.control}
				name="confirm"
				label="Confirm password"
				required
			>
				<InputPassword autoComplete="new-password" />
			</BaseForm.Item>
			<p className="text-xs text-muted-foreground">
				{teacher.user.name} will be signed out on every device. Give them the
				new password yourself; it isn't emailed. They can change it later in
				Settings.
			</p>
			<BaseButton type="submit" isLoading={isPending} className="h-10 w-full">
				Set password
			</BaseButton>
		</BaseForm>
	);
}
