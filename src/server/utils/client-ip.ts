import "server-only";
import { getIP } from "@better-auth/core/utils/ip";
import { env } from "@/config/env";

/** True when the deployment says which proxy headers to trust. */
export const proxyConfigured =
	env.IP_ADDRESS_HEADERS.length > 0 || env.TRUSTED_PROXIES.length > 0;

/**
 * Client-IP settings, shared with Better Auth (server/auth/index.ts) so its
 * rate limits and ours read the IP the same way.
 * - IP_ADDRESS_HEADERS: headers your proxy *sets* (overwrites), e.g.
 *   "cf-connecting-ip" on Cloudflare or "x-real-ip" with nginx.
 * - TRUSTED_PROXIES: proxies that *append* to x-forwarded-for; the chain is
 *   read from the right, skipping them, because the left end is client-supplied.
 * Without either, no header is trusted: x-forwarded-for comes straight from
 * the client when nothing in front of the app rewrites it, so anyone could
 * send a new "IP" with each request and never hit a per-IP limit.
 */
export const ipAddressOptions = proxyConfigured
	? {
			...(env.IP_ADDRESS_HEADERS.length > 0 && {
				ipAddressHeaders: env.IP_ADDRESS_HEADERS,
			}),
			...(env.TRUSTED_PROXIES.length > 0 && {
				trustedProxies: env.TRUSTED_PROXIES,
			}),
		}
	: // An empty list makes Better Auth read no header at all.
		{ ipAddressHeaders: [] as string[] };

/**
 * The client's IP, or undefined if it can't be trusted from these headers.
 * Callers must not lump unknown clients into one bucket.
 */
export function getClientIp(headers: Headers): string | undefined {
	if (!proxyConfigured) return undefined;
	return (
		getIP(headers, { advanced: { ipAddress: ipAddressOptions } }) ?? undefined
	);
}
