import { cn } from "@/lib/utils";

/** Gradient backgrounds; a name always gets the same one. */
const TONES = [
	"from-cyan-400 to-blue-600",
	"from-blue-400 to-indigo-600",
	"from-emerald-400 to-teal-600",
	"from-violet-400 to-fuchsia-600",
	"from-amber-400 to-orange-600",
	"from-rose-400 to-pink-600",
	"from-sky-400 to-indigo-500",
];

/** Up to two initials: "Ada Lovelace" → "AL", "ada" → "A". */
export function initials(name: string) {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	const letters =
		parts.length > 1
			? parts[0][0] + parts[parts.length - 1][0]
			: (parts[0]?.[0] ?? "?");
	return letters.toUpperCase();
}

function toneFor(name: string) {
	let hash = 0;
	for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
	return TONES[Math.abs(hash) % TONES.length];
}

/** Initials avatar with a stable per-name gradient. */
export function UserAvatar({
	name,
	className,
}: {
	name: string;
	className?: string;
}) {
	return (
		<span
			aria-hidden
			className={cn(
				"flex size-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br text-xs font-semibold text-white shadow-sm ring-2 ring-background",
				toneFor(name),
				className,
			)}
		>
			{initials(name)}
		</span>
	);
}
