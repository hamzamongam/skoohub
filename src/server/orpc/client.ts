import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { router } from "@/features/router";

// Browser: same origin. Server: the app's public URL (BETTER_AUTH_URL).
function baseUrl() {
	if (typeof window !== "undefined") return window.location.origin;
	const url = process.env.BETTER_AUTH_URL;
	if (!url) throw new Error("BETTER_AUTH_URL is not set. See .env.example.");
	return url;
}

const link = new RPCLink({ url: () => `${baseUrl()}/api/rpc` });

/** Plain typed client: await client.task.getAll({ page: 1 }) */
export const client: RouterClient<typeof router> = createORPCClient(link);

/** TanStack Query helpers: useQuery(orpc.task.getAll.queryOptions({ input })) */
export const orpc = createTanstackQueryUtils(client);
