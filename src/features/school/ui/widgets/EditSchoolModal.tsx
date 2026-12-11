"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import { BaseInput } from "@/components/base/input";
import { BaseSelect } from "@/components/base/select";
import { Textarea } from "@/components/ui/textarea";
import type { TSchoolDetail } from "../../domain/school.schema";
import { useEditSchoolForm } from "../hooks/useEditSchoolForm";

const STATUS_OPTIONS = [
	{ value: "COMPLETED", label: "Active (onboarding done)" },
	{ value: "PENDING", label: "Onboarding" },
];

/** "Edit school" button and dialog. */
export function EditSchoolModal({ school }: { school: TSchoolDetail }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<BaseButton
				type="button"
				variant="outline"
				className="h-10"
				leftIcon={<Pencil className="size-4" />}
				onClick={() => setOpen(true)}
			>
				Edit school
			</BaseButton>
			<BaseModal
				open={open}
				onOpenChange={(next) => setOpen(Boolean(next))}
				title="Edit school"
				className="sm:max-w-lg"
			>
				{/* Mounted only while open, so the form starts from current data. */}
				{open && (
					<EditSchoolForm school={school} onDone={() => setOpen(false)} />
				)}
			</BaseModal>
		</>
	);
}

function EditSchoolForm({
	school,
	onDone,
}: {
	school: TSchoolDetail;
	onDone: () => void;
}) {
	const { form, handleSubmit, isPending } = useEditSchoolForm(school, onDone);
	return (
		<BaseForm form={form} onSubmit={handleSubmit} className="grid gap-4">
			<BaseForm.Item control={form.control} name="name" label="Name" required>
				<BaseInput placeholder="School name" />
			</BaseForm.Item>
			<BaseForm.Item control={form.control} name="website" label="Website">
				<BaseInput placeholder="https://example.edu" />
			</BaseForm.Item>
			<BaseForm.Item control={form.control} name="address" label="Address">
				<Textarea placeholder="Street, city, state" className="min-h-20" />
			</BaseForm.Item>
			<BaseForm.Item
				control={form.control}
				name="onboardingStatus"
				label="Status"
				required
			>
				<BaseSelect data={STATUS_OPTIONS} />
			</BaseForm.Item>
			<p className="text-xs text-muted-foreground">
				Setting a school back to Onboarding sends its admin to the onboarding
				wizard on their next visit.
			</p>
			<BaseButton type="submit" isLoading={isPending} className="h-10 w-full">
				Save changes
			</BaseButton>
		</BaseForm>
	);
}
