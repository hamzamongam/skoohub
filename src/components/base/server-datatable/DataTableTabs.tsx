"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface DataTableTab {
	value: string;
	label: string;
}

/** Segmented filter tabs above a table (e.g. by status); scrolls on small screens. */
export function DataTableTabs({
	tabs,
	value,
	onChange,
}: {
	tabs: DataTableTab[];
	value?: string;
	onChange?: (value: string) => void;
}) {
	return (
		<Tabs
			value={value}
			onValueChange={(next) => onChange?.(String(next))}
			className="max-w-full overflow-x-auto"
		>
			<TabsList className="h-9 bg-muted/70">
				{tabs.map((tab) => (
					<TabsTrigger
						key={tab.value}
						value={tab.value}
						className="flex-none px-3 text-[13px]"
					>
						{tab.label}
					</TabsTrigger>
				))}
			</TabsList>
		</Tabs>
	);
}
