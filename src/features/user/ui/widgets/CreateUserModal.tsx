"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useWatch } from "react-hook-form";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import { BaseInput } from "@/components/base/input";
import { BaseSelect } from "@/components/base/select";
import { ROLE_LABELS } from "@/config/roles";
import { SchoolPicker } from "@/features/school/ui/components/SchoolPicker";
import { CREATABLE_ROLES } from "../../domain/user.schema";
import { useCreateUserForm } from "../hooks/useCreateUserForm";

const ROLE_CHOICES = CREATABLE_ROLES.map((role) => ({
	value: role,
	label: role === "user" ? "User (no school)" : ROLE_LABELS[role],
}));

/**
 * "Add user" button and dialog (super admins). Pass `school` to add an
 * admin for that school (the role and school are then fixed).
 */
export function CreateUserModal({
	school,
}: {
	school?: { id: string; name: string };
}) {
	const [open, setOpen] = useState(false);
	const title = school ? `Add admin to ${school.name}` : "Add user";
	return (
		<>
			<BaseButton
				type="button"
				variant={school ? "outline" : "default"}
				className="h-10"
				leftIcon={<UserPlus className="size-4" />}
				onClick={() => setOpen(true)}
			>
				{school ? "Add admin" : "Add user"}
			</BaseButton>
			<BaseModal
				open={open}
				onOpenChange={(next) => setOpen(Boolean(next))}
				title={title}
				className="sm:max-w-lg"
			>
				{/* Mounted only while open, so each time starts empty. */}
				{open && (
					<CreateUserForm schoolId={school?.id} onDone={() => setOpen(false)} />
				)}
			</BaseModal>
		</>
	);
}

function CreateUserForm({
	schoolId,
	onDone,
}: {
	schoolId?: string;
	onDone: () => void;
}) {
	const { form, handleSubmit, isPending } = useCreateUserForm({
		schoolId,
		onSuccess: onDone,
	});
	const role = useWatch({ control: form.control, name: "role" });

	return (
		<BaseForm form={form} onSubmit={handleSubmit} className="grid gap-4">
			<BaseForm.Item control={form.control} name="name" label="Name" required>
				<BaseInput placeholder="Full name" />
			</BaseForm.Item>
			<BaseForm.Item control={form.control} name="email" label="Email" required>
				<BaseInput type="email" placeholder="name@example.com" />
			</BaseForm.Item>
			{!schoolId && (
				<BaseForm.Item control={form.control} name="role" label="Role" required>
					<BaseSelect data={ROLE_CHOICES} />
				</BaseForm.Item>
			)}
			{!schoolId && role === "schoolAdmin" && (
				<BaseForm.Item
					control={form.control}
					name="schoolId"
					label="School"
					required
				>
					<SchoolPicker />
				</BaseForm.Item>
			)}
			<p className="text-xs text-muted-foreground">
				They'll get an email with a link to set their password. Teachers and
				students are added by their school.
			</p>
			<BaseButton type="submit" isLoading={isPending} className="h-10 w-full">
				{schoolId ? "Add admin" : "Add user"}
			</BaseButton>
		</BaseForm>
	);
}
