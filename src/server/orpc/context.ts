/** Accepted x-request-id values: short and log-safe. */
const REQUEST_ID = /^[\w.-]{1,64}$/;

/** The incoming x-request-id if well-formed, otherwise a new UUID. */
export function requestIdFrom(headers: Headers) {
	const incoming = headers.get("x-request-id");
	return incoming && REQUEST_ID.test(incoming) ? incoming : crypto.randomUUID();
}

/**
 * Initial context for every oRPC request (built in app/api/rpc/[...rest]/route.ts).
 * `requestId` ties log lines to a request; it is echoed in the x-request-id
 * response header so a user-reported error can be found in the logs. A client
 * can still send its own ID, so treat it as a lookup aid, not proof.
 */
export function createContext(request: Request) {
	return {
		headers: request.headers,
		requestId: requestIdFrom(request.headers),
	};
}

export type Context = ReturnType<typeof createContext>;
