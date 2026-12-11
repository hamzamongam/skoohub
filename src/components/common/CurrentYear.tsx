import { cacheLife } from "next/cache";

/**
 * The current year for footers. Cached so prerendered pages can use it
 * (a bare `new Date()` would make the page dynamic); refreshed daily.
 */
export async function CurrentYear() {
	"use cache";
	cacheLife("days");
	return new Date().getFullYear();
}
