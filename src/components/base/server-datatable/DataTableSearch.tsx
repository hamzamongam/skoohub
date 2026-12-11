"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { SEARCH_MAX_LENGTH } from "@/lib/search-params";

/**
 * Search box that reports changes after typing pauses (400 ms), so the list
 * isn't refetched on every keystroke. Follows outside changes to `value`
 * (e.g. a "clear filters" link).
 */
export function DataTableSearch({
	value = "",
	onChange,
	placeholder = "Search…",
}: {
	value?: string;
	onChange: (value: string) => void;
	placeholder?: string;
}) {
	const [input, setInput] = useState(value);
	// Adjust state during render (React's recommendation over an effect).
	const [prevValue, setPrevValue] = useState(value);
	if (value !== prevValue) {
		setPrevValue(value);
		setInput(value);
	}

	useEffect(() => {
		if (input === value) return;
		const timer = setTimeout(() => onChange(input), 400);
		return () => clearTimeout(timer);
	}, [input, value, onChange]);

	return (
		<div className="relative w-full flex-1 sm:w-64 sm:flex-none">
			<Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" />
			<input
				type="search"
				aria-label={placeholder}
				placeholder={placeholder}
				value={input}
				onChange={(event) => setInput(event.target.value)}
				autoComplete="off"
				maxLength={SEARCH_MAX_LENGTH}
				className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm shadow-xs transition-[box-shadow,border-color] outline-none placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-3 focus:ring-ring"
			/>
		</div>
	);
}
