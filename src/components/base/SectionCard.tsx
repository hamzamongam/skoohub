import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Dashboard panel: title, optional description and action, then content. */
export function SectionCard({
	title,
	description,
	action,
	children,
	className,
}: {
	title: ReactNode;
	description?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"flex h-full flex-col rounded-2xl border border-border/60 bg-card p-5 shadow-xs md:p-6",
				className,
			)}
		>
			<header className="mb-5 flex items-start justify-between gap-4">
				<div className="space-y-1">
					<h2 className="font-heading text-base font-semibold">{title}</h2>
					{description && (
						<p className="text-sm text-muted-foreground">{description}</p>
					)}
				</div>
				{action}
			</header>
			<div className="flex-1">{children}</div>
		</section>
	);
}
