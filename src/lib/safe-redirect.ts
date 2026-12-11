/** Placeholder origin for parsing; only used to tell same-site from external. */
const BASE = "http://same-site.invalid";

/**
 * Returns `url` as a same-site path ("/path?query#hash"), or `fallback` if it
 * would leave the site. Parses like the browser does, so tricks such as
 * "//evil.com", "/\evil.com" or "/%09/evil.com" are caught, rather than
 * pattern-matching the string.
 */
export function safeRedirectPath(
	url: string | null | undefined,
	fallback = "/",
): string {
	if (!url?.startsWith("/")) return fallback;
	// Browsers strip tabs/newlines and treat "\" as "/" in URLs.
	// biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting control characters is the point
	if (/[\\\u0000-\u001f\u007f]/.test(url)) return fallback;
	try {
		const parsed = new URL(url, BASE);
		if (parsed.origin !== BASE) return fallback;
		return `${parsed.pathname}${parsed.search}${parsed.hash}`;
	} catch {
		return fallback;
	}
}
