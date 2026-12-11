"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { BaseInput } from "@/components/base/input";
import { useOrpcMutation } from "@/hooks/useOrpcMutation";
import { orpc } from "@/server/orpc/client";
import {
	CreateSubjectSchema,
	type TSubject,
} from "../../domain/subject.schema";

/** Add a subject, or rename `subject` when given. */
export function SubjectFormModal({
	open,
	subject,
	onClose,
}: {
	open: boolean;
	subject?: TSubject;
	onClose: () => void;
}) {
	return (
		<BaseModal
			open={open}
			onOpenChange={(next) => !next && onClose()}
			title={subject ? "Rename subject" : "Add subject"}
			className="sm:max-w-md"
		>
			{/* Mounted only while open, so the form starts from current data. */}
			{open && <SubjectForm subject={subject} onDone={onClose} />}
		</BaseModal>
	);
}

function SubjectForm({
	subject,
	onDone,
}: {
	subject?: TSubject;
	onDone: () => void;
}) {
	const queryClient = useQueryClient();
	const [form] = useBaseForm({
		schema: CreateSubjectSchema,
		defaultValues: { name: subject?.name ?? "" },
	});
	const onSuccess = () => {
		queryClient.invalidateQueries({ queryKey: orpc.subject.key() });
		// Exam setup lists subjects too.
		queryClient.invalidateQueries({ queryKey: orpc.exam.key() });
		onDone();
	};
	const create = useOrpcMutation(
		orpc.subject.create.mutationOptions({ onSuccess }),
	);
	const rename = useOrpcMutation(
		orpc.subject.update.mutationOptions({ onSuccess }),
	);

	return (
		<BaseForm
			form={form}
			onSubmit={({ name }: { name: string }) =>
				subject
					? rename.mutate({ id: subject.id, name })
					: create.mutate({ name })
			}
			className="grid gap-4"
		>
			<BaseForm.Item control={form.control} name="name" label="Name" required>
				<BaseInput placeholder="Mathematics" />
			</BaseForm.Item>
			<BaseButton
				type="submit"
				isLoading={create.isPending || rename.isPending}
				className="h-10 w-full"
			>
				{subject ? "Save" : "Add subject"}
			</BaseButton>
		</BaseForm>
	);
}
