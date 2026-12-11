"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { BaseSelect } from "@/components/base/select";
import { orpc } from "@/server/orpc/client";

// Select items can't use "" as a value, so "no teacher" gets a placeholder id.
const NONE = "__none";

/**
 * Picks an active teacher of the school (school admins only: it reads the
 * Staff list). Deactivated teachers aren't offered. `value` "" = none.
 */
export function TeacherSelect({
	value,
	onChange,
	allowNone = false,
	noneLabel = "No teacher",
	placeholder = "Choose a teacher",
	/** Shows "class teacher of …" next to names (when picking a class teacher). */
	showHomeroom = false,
}: {
	value?: string | null;
	onChange?: (value: string) => void;
	allowNone?: boolean;
	noneLabel?: string;
	placeholder?: string;
	showHomeroom?: boolean;
}) {
	const { data, isLoading } = useQuery(orpc.teacher.list.queryOptions());
	const options = useMemo(() => {
		const teachers = (data?.data ?? [])
			.filter((t) => t.isActive || t.id === value)
			.map((t) => ({
				value: t.id,
				label:
					showHomeroom && t.classTeacherOf
						? `${t.user.name} (class teacher of ${t.classTeacherOf.name})`
						: t.user.name,
			}));
		return allowNone
			? [{ value: NONE, label: noneLabel }, ...teachers]
			: teachers;
	}, [data, value, allowNone, noneLabel, showHomeroom]);

	return (
		<BaseSelect
			data={options}
			value={value ? value : allowNone ? NONE : undefined}
			onChange={(v: string) => onChange?.(v === NONE ? "" : v)}
			placeholder={isLoading ? "Loading teachers…" : placeholder}
			disabled={isLoading}
		/>
	);
}
