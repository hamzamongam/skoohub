"use client";

import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { BaseInput } from "@/components/base/input";
import { BaseSelect } from "@/components/base/select";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { orpc } from "@/server/orpc/client";
import type { AcademicYearResponse } from "../../domain/exam.schema";

export const GRADING_OPTIONS = [
	{ value: "PERCENTAGE", label: "Percentage" },
	{ value: "GPA", label: "GPA" },
	{ value: "LETTER", label: "Letter grades" },
];

const ACTIVE_OPTIONS = [
	{ value: "yes", label: "Yes, this is the current session" },
	{ value: "no", label: "No" },
];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const YearFormSchema = z
	.object({
		name: z.string().trim().min(2, "Name is required").max(40),
		startDate: z.string().regex(DATE, "Pick a start date"),
		endDate: z.string().regex(DATE, "Pick an end date"),
		gradingSystem: z.enum(["GPA", "PERCENTAGE", "LETTER"]),
		isActive: z.enum(["yes", "no"]),
	})
	.refine((v) => v.startDate < v.endDate, {
		message: "End date must be after the start date",
		path: ["endDate"],
	});
type YearForm = z.infer<typeof YearFormSchema>;

/** YYYY-MM-DD for a date input (dates are stored at midnight UTC). */
const toInput = (date: Date | string) =>
	new Date(date).toISOString().slice(0, 10);

/** Add an academic year (session), or edit `year` when given. */
export function AcademicYearFormModal({
	open,
	year,
	onClose,
}: {
	open: boolean;
	year?: AcademicYearResponse;
	onClose: () => void;
}) {
	return (
		<BaseModal
			open={open}
			onOpenChange={(next) => !next && onClose()}
			title={year ? "Edit session" : "Add session"}
			className="sm:max-w-md"
		>
			{/* Mounted only while open, so the form starts from current data. */}
			{open && <YearFormBody year={year} onDone={onClose} />}
		</BaseModal>
	);
}

function YearFormBody({
	year,
	onDone,
}: {
	year?: AcademicYearResponse;
	onDone: () => void;
}) {
	const queryClient = useQueryClient();
	const [form] = useBaseForm({
		schema: YearFormSchema,
		defaultValues: year
			? {
					name: year.name,
					startDate: toInput(year.startDate),
					endDate: toInput(year.endDate),
					gradingSystem: year.gradingSystem,
					isActive: year.isActive ? "yes" : "no",
				}
			: {
					name: "",
					startDate: "",
					endDate: "",
					gradingSystem: "PERCENTAGE",
					isActive: "yes",
				},
	});
	const onSuccess = () => {
		// Exams, invoices and the dashboard read the current session.
		queryClient.invalidateQueries({ queryKey: orpc.exam.key() });
		queryClient.invalidateQueries({ queryKey: orpc.billing.key() });
		onDone();
	};
	const create = useOrpcMutation(
		orpc.exam.createAcademicYear.mutationOptions({ onSuccess }),
	);
	const update = useOrpcMutation(
		orpc.exam.updateAcademicYear.mutationOptions({ onSuccess }),
	);

	const submit = ({ isActive, ...values }: YearForm) => {
		const data = { ...values, isActive: isActive === "yes" };
		if (year) update.mutate({ id: year.id, ...data });
		else create.mutate(data);
	};

	return (
		<BaseForm form={form} onSubmit={submit} className="grid gap-4">
			<BaseForm.Item control={form.control} name="name" label="Name" required>
				<BaseInput placeholder="2026-27" />
			</BaseForm.Item>
			<div className="grid grid-cols-2 gap-3">
				<BaseForm.Item
					control={form.control}
					name="startDate"
					label="Starts"
					required
				>
					<BaseInput type="date" />
				</BaseForm.Item>
				<BaseForm.Item
					control={form.control}
					name="endDate"
					label="Ends"
					required
				>
					<BaseInput type="date" />
				</BaseForm.Item>
			</div>
			<BaseForm.Item
				control={form.control}
				name="gradingSystem"
				label="Grading"
				required
			>
				<BaseSelect data={GRADING_OPTIONS} />
			</BaseForm.Item>
			<BaseForm.Item
				control={form.control}
				name="isActive"
				label="Current session?"
				required
			>
				<BaseSelect data={ACTIVE_OPTIONS} />
			</BaseForm.Item>
			<p className="text-xs text-muted-foreground">
				Only one session is current. Making this one current ends the other.
			</p>
			<BaseButton
				type="submit"
				isLoading={create.isPending || update.isPending}
				className="h-10 w-full"
			>
				{year ? "Save" : "Add session"}
			</BaseButton>
		</BaseForm>
	);
}
