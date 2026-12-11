"use client";

import { useQuery } from "@tanstack/react-query";
import { Ban, GraduationCap, School, Users } from "lucide-react";
import { StatCards } from "@/components/base/StatCards";
import { orpc } from "@/server/orpc/client";

/** Counts by role; clicking a card switches the list tab. */
export function UserStats({
	activeTab,
	onSelect,
}: {
	activeTab?: string;
	/** Without it the cards are plain (not clickable). */
	onSelect?: (tab: string) => void;
}) {
	const { data } = useQuery(orpc.user.stats.queryOptions());
	const stats = data?.data;

	return (
		<StatCards
			activeKey={activeTab}
			onSelect={onSelect}
			cards={[
				{
					key: "all",
					label: "Total users",
					value: stats?.total,
					icon: Users,
					tone: "text-primary bg-primary/10",
				},
				{
					key: "schoolAdmin",
					label: "School admins",
					value: stats?.byRole.schoolAdmin,
					icon: School,
					tone: "text-sky-600 bg-sky-500/10",
				},
				{
					key: "student",
					label: "Students",
					value: stats?.byRole.student,
					icon: GraduationCap,
					tone: "text-emerald-600 bg-emerald-500/10",
				},
				{
					key: "banned",
					label: "Banned",
					value: stats?.banned,
					icon: Ban,
					tone: "text-rose-600 bg-rose-500/10",
				},
			]}
		/>
	);
}
