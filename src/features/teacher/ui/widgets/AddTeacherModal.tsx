"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import { BaseInput } from "@/components/base/input";
import { useAddTeacherForm } from "../hooks/useTeacherActions";

/** "Add teacher" button and dialog (school admins). */
export function AddTeacherModal() {
	const [open, setOpen] = useState(false);
	return (
		<>
			<BaseButton
				type="button"
				className="h-10"
				leftIcon={<UserPlus className="size-4" />}
				onClick={() => setOpen(true)}
			>
				Add teacher
			</BaseButton>
			<BaseModal
				open={open}
				onOpenChange={(next) => setOpen(Boolean(next))}
				title="Add teacher"
				className="sm:max-w-md"
			>
				{/* Mounted only while open, so each time starts empty. */}
				{open && <AddTeacherForm onDone={() => setOpen(false)} />}
			</BaseModal>
		</>
	);
}

function AddTeacherForm({ onDone }: { onDone: () => void }) {
	const { form, handleSubmit, isPending } = useAddTeacherForm(onDone);
	return (
		<BaseForm form={form} onSubmit={handleSubmit} className="grid gap-4">
			<BaseForm.Item control={form.control} name="name" label="Name" required>
				<BaseInput placeholder="Full name" />
			</BaseForm.Item>
			<BaseForm.Item control={form.control} name="email" label="Email" required>
				<BaseInput type="email" placeholder="teacher@school.edu" />
			</BaseForm.Item>
			<p className="text-xs text-muted-foreground">
				They'll get an email with a link to set their password.
			</p>
			<BaseButton type="submit" isLoading={isPending} className="h-10 w-full">
				Add teacher
			</BaseButton>
		</BaseForm>
	);
}
