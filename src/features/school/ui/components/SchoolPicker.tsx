"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";
import { useDeferredValue, useState } from "react";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { orpc } from "@/server/orpc/client";

interface SchoolPickerProps {
	value?: string;
	onChange?: (schoolId: string) => void;
	disabled?: boolean;
}

/**
 * Searchable school select for super admins. Searches on the server, so it
 * works with any number of schools (shows the first 20 matches).
 */
export function SchoolPicker({ value, onChange, disabled }: SchoolPickerProps) {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	// Name of the chosen school, kept so the trigger shows it after searching.
	const [label, setLabel] = useState<string>();
	const query = useDeferredValue(search.trim());

	const { data, isFetching } = useQuery({
		...orpc.school.list.queryOptions({
			input: { search: query || undefined, page: 1, limit: 20 },
		}),
		enabled: open,
	});
	const schools = data?.data ?? [];

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger
				disabled={disabled}
				role="combobox"
				aria-expanded={open}
				className={cn(
					"flex h-10 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 text-sm shadow-sm",
					"focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
				)}
			>
				<span className={cn("truncate", !value && "text-muted-foreground")}>
					{value ? (label ?? "Selected school") : "Choose a school…"}
				</span>
				<ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
			</PopoverTrigger>
			<PopoverContent className="w-(--anchor-width) p-0" align="start">
				{/* Results come from the server, so cmdk's own filtering is off. */}
				<Command shouldFilter={false}>
					<CommandInput
						placeholder="Search schools…"
						value={search}
						onValueChange={setSearch}
					/>
					<CommandList>
						<CommandEmpty>
							{isFetching ? "Searching…" : "No schools found."}
						</CommandEmpty>
						<CommandGroup>
							{schools.map((school) => (
								<CommandItem
									key={school.id}
									value={school.id}
									onSelect={() => {
										setLabel(school.name);
										onChange?.(school.id);
										setOpen(false);
									}}
								>
									<Check
										className={cn(
											"mr-2 size-4",
											value === school.id ? "opacity-100" : "opacity-0",
										)}
									/>
									<span className="truncate">{school.name}</span>
									<span className="ml-auto pl-2 text-xs text-muted-foreground">
										/{school.slug}
									</span>
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}
