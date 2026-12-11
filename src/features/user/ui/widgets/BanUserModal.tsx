"use client";

import { z } from "zod";
import { BaseButton } from "@/components/base/button";
import BaseModal from "@/components/base/dialog/BaseModal";
import BaseForm from "@/components/base/forms";
import useBaseForm from "@/components/base/forms/useBaseForm";
import { BaseSelect } from "@/components/base/select";
import { Textarea } from "@/components/ui/textarea";
import type { TBanUser, TManagedUser } from "../../domain/user.schema";
import { BAN_DURATION_OPTIONS } from "../components/user-options";

const BanFormSchema = z.object({
	banReason: z.string().trim().max(300, "Keep it under 300 characters"),
	/** Days as a string from the select, or "permanent". */
	banDays: z.string(),
});

/** Ban dialog with a reason and duration. Open it by passing a user. */
export function BanUserModal({
	user,
	onClose,
	onBan,
	isPending,
}: {
	user: TManagedUser | null;
	onClose: () => void;
	onBan: (input: TBanUser) => Promise<unknown>;
	isPending: boolean;
}) {
	return (
		<BaseModal
			open={user !== null}
			onOpenChange={(open) => !open && onClose()}
			title="Ban user"
		>
			{user && (
				<BanForm
					user={user}
					onBan={onBan}
					onDone={onClose}
					isPending={isPending}
				/>
			)}
		</BaseModal>
	);
}

function BanForm({
	user,
	onBan,
	onDone,
	isPending,
}: {
	user: TManagedUser;
	onBan: (input: TBanUser) => Promise<unknown>;
	onDone: () => void;
	isPending: boolean;
}) {
	const [form] = useBaseForm({
		schema: BanFormSchema,
		defaultValues: { banReason: "", banDays: "permanent" },
	});

	const handleSubmit = async (values: z.output<typeof BanFormSchema>) => {
		await onBan({
			id: user.id,
			banReason: values.banReason || undefined,
			banDays:
				values.banDays === "permanent" ? undefined : Number(values.banDays),
		});
		onDone();
	};

	return (
		<BaseForm form={form} onSubmit={handleSubmit} className="grid gap-4">
			<p className="text-sm text-muted-foreground">
				{user.name} will be signed out and can't sign in while banned.
			</p>
			<BaseForm.Item control={form.control} name="banReason" label="Reason">
				<Textarea
					placeholder="Optional; the user sees this when signing in"
					className="min-h-20"
				/>
			</BaseForm.Item>
			<BaseForm.Item
				control={form.control}
				name="banDays"
				label="Duration"
				required
			>
				<BaseSelect data={BAN_DURATION_OPTIONS} />
			</BaseForm.Item>
			<BaseButton
				type="submit"
				variant="destructive"
				isLoading={isPending}
				className="mt-2 h-10 w-full"
			>
				Ban user
			</BaseButton>
		</BaseForm>
	);
}
