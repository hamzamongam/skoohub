import { appConfig } from "@/config/app";

/**
 * Date-only values ("YYYY-MM-DD", e.g. due dates) are stored as UTC midnight
 * and compared as calendar days. "Today" is the date in appConfig.timeZone,
 * so the server, the browser and server-side prefetching all agree,
 * whatever the server's or the user's own time zone.
 */

const MS_PER_DAY = 86_400_000;

/** Today's date ("YYYY-MM-DD") in the app's time zone. */
export function todayIso(now: Date = new Date()): string {
	// en-CA formats as YYYY-MM-DD.
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: appConfig.timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(now);
}

/** "YYYY-MM-DD" → Date at UTC midnight (how date-only columns are stored). */
export function isoDateToUtc(day: string): Date {
	return new Date(`${day}T00:00:00.000Z`);
}

/** Whole days from `from` to `to` (both "YYYY-MM-DD"); negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
	return Math.round(
		(isoDateToUtc(to).getTime() - isoDateToUtc(from).getTime()) / MS_PER_DAY,
	);
}

/** Adds whole days to a "YYYY-MM-DD" date. */
export function addDaysIso(day: string, days: number): string {
	return new Date(isoDateToUtc(day).getTime() + days * MS_PER_DAY)
		.toISOString()
		.slice(0, 10);
}

/** Formats a "YYYY-MM-DD" date for display, without time zone shifts. */
export function formatIsoDate(day: string): string {
	return isoDateToUtc(day).toLocaleDateString(appConfig.locale, {
		dateStyle: "medium",
		timeZone: "UTC",
	});
}

/** Short "9 Dec" label for a "YYYY-MM-DD" date. */
export function formatShortIsoDate(day: string): string {
	return isoDateToUtc(day).toLocaleDateString(appConfig.locale, {
		day: "numeric",
		month: "short",
		timeZone: "UTC",
	});
}

/** Formats a timestamp (ISO string) as a date in the app's time zone. */
export function formatTimestampDate(iso: string): string {
	return new Date(iso).toLocaleDateString(appConfig.locale, {
		dateStyle: "medium",
		timeZone: appConfig.timeZone,
	});
}

/** "Good morning" / "Good afternoon" / "Good evening" in the app's time zone. */
export function greeting(now: Date = new Date()): string {
	const hour = Number(
		new Intl.DateTimeFormat("en-GB", {
			timeZone: appConfig.timeZone,
			hour: "2-digit",
			hourCycle: "h23",
		}).format(now),
	);
	if (hour < 12) return "Good morning";
	if (hour < 17) return "Good afternoon";
	return "Good evening";
}

/** Relative time for activity feeds: "just now", "5m ago", "3h ago", "2d ago", else a date. */
export function timeAgo(iso: string, now: Date = new Date()): string {
	const minutes = Math.floor(
		(now.getTime() - new Date(iso).getTime()) / 60_000,
	);
	if (minutes < 1) return "just now";
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	if (days < 7) return `${days}d ago`;
	return formatTimestampDate(iso);
}
