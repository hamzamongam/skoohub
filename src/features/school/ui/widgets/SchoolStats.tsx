"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, School, Sparkles } from "lucide-react";
import { StatCards } from "@/components/base/StatCards";
import { orpc } from "@/server/orpc/client";

/** School totals; clicking a card switches the list tab (when onSelect is set). */
export function SchoolStats({
	activeTab,
	onSelect,
}: {
	activeTab?: string;
	onSelect?: (tab: string) => void;
}) {
	const { data } = useQuery(orpc.school.stats.queryOptions());
	const stats = data?.data;

	return (
		<StatCards
			activeKey={activeTab}
			onSelect={onSelect}
			cards={[
				{
					key: "all",
					label: "Total schools",
					value: stats?.total,
					icon: School,
					tone: "text-primary bg-primary/10",
				},
				{
					key: "COMPLETED",
					label: "Active",
					value: stats?.completed,
					icon: CheckCircle2,
					tone: "text-emerald-600 bg-emerald-500/10",
				},
				{
					key: "PENDING",
					label: "Onboarding",
					value: stats?.pendingOnboarding,
					icon: Clock,
					tone: "text-amber-600 bg-amber-500/10",
				},
				{
					key: "new",
					label: "New (30 days)",
					value: stats?.newLast30Days,
					icon: Sparkles,
					tone: "text-violet-600 bg-violet-500/10",
				},
			]}
		/>
	);
}
