"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import { BaseInput } from "@/components/base/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateSchoolForm } from "../hooks/useCreateSchoolForm";

/** "Add school" button and dialog (super admins). */
export function CreateSchoolModal() {
	const [open, setOpen] = useState(false);
	return (
		<>
			<BaseButton
				type="button"
				className="h-10"
				leftIcon={<Plus className="size-4" />}
				onClick={() => setOpen(true)}
			>
				Add school
			</BaseButton>
			<BaseModal
				open={open}
				onOpenChange={(next) => setOpen(Boolean(next))}
				title="Add school"
				className="sm:max-w-lg"
			>
				{/* Mounted only while open, so each time starts empty. */}
				{open && <CreateSchoolForm onDone={() => setOpen(false)} />}
			</BaseModal>
		</>
	);
}

function CreateSchoolForm({ onDone }: { onDone: () => void }) {
	const { form, handleSubmit, isPending } = useCreateSchoolForm(onDone);
	return (
		<BaseForm form={form} onSubmit={handleSubmit} className="grid gap-4">
			<BaseForm.Item
				control={form.control}
				name="name"
				label="School name"
				required
			>
				<BaseInput placeholder="Green Valley School" />
			</BaseForm.Item>
			<BaseForm.Item control={form.control} name="website" label="Website">
				<BaseInput placeholder="https://example.edu" />
			</BaseForm.Item>
			<BaseForm.Item control={form.control} name="address" label="Address">
				<Textarea placeholder="Street, city, state" className="min-h-20" />
			</BaseForm.Item>

			<div className="border-t border-border/60 pt-4">
				<p className="text-sm font-medium">School admin</p>
				<p className="text-xs text-muted-foreground">
					Runs this school. They'll get an email to set a password, then go
					through onboarding (classes, subjects, staff).
				</p>
			</div>
			<BaseForm.Item
				control={form.control}
				name="adminName"
				label="Admin name"
				required
			>
				<BaseInput placeholder="Full name" />
			</BaseForm.Item>
			<BaseForm.Item
				control={form.control}
				name="adminEmail"
				label="Admin email"
				required
			>
				<BaseInput type="email" placeholder="admin@school.edu" />
			</BaseForm.Item>

			<BaseButton type="submit" isLoading={isPending} className="h-10 w-full">
				Add school
			</BaseButton>
		</BaseForm>
	);
}
