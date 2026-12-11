"use client";

import { CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FC, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface NavSearchItem {
	title: string;
	/** Parent menu, shown for context (e.g. "Students"). */
	group?: string;
	url: string;
}

/**
 * "Go to page" box: filters the pages the user can open and navigates on
 * Enter or click. Items come from the app (the role's sidebar menu).
 */
const NavSearch: FC<{ items?: NavSearchItem[] }> = ({ items = [] }) => {
	const router = useRouter();
	const listId = useId();
	const [query, setQuery] = useState("");
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(0);

	const q = query.trim().toLowerCase();
	const matches = q
		? items
				.filter((item) =>
					`${item.group ?? ""} ${item.title}`.toLowerCase().includes(q),
				)
				.slice(0, 8)
		: [];

	const go = (item?: NavSearchItem) => {
		if (!item) return;
		router.push(item.url);
		setQuery("");
		setOpen(false);
	};

	return (
		<div className="relative hidden max-w-md flex-1 md:block">
			<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
			<input
				type="search"
				role="combobox"
				aria-expanded={open && matches.length > 0}
				aria-controls={listId}
				aria-label="Go to page"
				placeholder="Go to page…"
				value={query}
				onChange={(e) => {
					setQuery(e.target.value);
					setActive(0);
					setOpen(true);
				}}
				onFocus={() => setOpen(true)}
				// Delay so a click on a result lands before the list closes.
				onBlur={() => setTimeout(() => setOpen(false), 150)}
				onKeyDown={(e) => {
					if (e.key === "ArrowDown")
						setActive((i) => Math.min(i + 1, matches.length - 1));
					else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
					else if (e.key === "Enter") go(matches[active]);
					else if (e.key === "Escape") setOpen(false);
					else return;
					e.preventDefault();
				}}
				className="h-10 w-full rounded-xl border-none bg-muted/30 pl-9 pr-3 text-sm outline-none transition-all focus:ring-2 focus:ring-primary/20"
			/>
			{open && q && (
				<div
					id={listId}
					role="listbox"
					className="absolute top-12 z-50 w-full overflow-hidden rounded-xl border border-border/60 bg-popover p-1 shadow-xl"
				>
					{matches.length ? (
						matches.map((item, i) => (
							<button
								key={item.url}
								type="button"
								role="option"
								aria-selected={i === active}
								onMouseEnter={() => setActive(i)}
								onClick={() => go(item)}
								className={cn(
									"flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm",
									i === active && "bg-muted",
								)}
							>
								<span>
									{item.group && (
										<span className="text-muted-foreground">
											{item.group} ›{" "}
										</span>
									)}
									{item.title}
								</span>
								{i === active && (
									<CornerDownLeft className="size-3.5 text-muted-foreground" />
								)}
							</button>
						))
					) : (
						<p className="px-3 py-2 text-sm text-muted-foreground">
							No matching page
						</p>
					)}
				</div>
			)}
		</div>
	);
};

export default NavSearch;
