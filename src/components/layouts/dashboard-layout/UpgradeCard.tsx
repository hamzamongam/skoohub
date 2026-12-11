"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

/** "Upgrade to Pro" card for the bottom of the sidebar (school admins). */
export function UpgradeCard() {
	return (
		<div className="mt-auto px-4 py-6 group-data-[collapsible=icon]:hidden">
			<div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-primary/10 via-primary/5 to-transparent p-4 border border-primary/10 shadow-sm transition-all hover:shadow-md hover:border-primary/20">
				<div className="absolute top-[-10%] right-[-10%] w-20 h-20 bg-primary/10 rounded-full blur-2xl" />
				<Sparkles className="size-5 text-primary mb-3" />
				<h4 className="font-(--font-bold) text-sm tracking-tight mb-1">
					Upgrade to Pro
				</h4>
				<p className="text-label-caps text-muted-foreground/50! mb-4 tracking-normal">
					Unlock advanced features
				</p>
				<Button
					size="sm"
					className="w-full h-8 rounded-lg font-bold text-[11px] shadow-sm transform transition-transform hover:scale-[1.02]"
				>
					Get Started
				</Button>
			</div>
		</div>
	);
}
