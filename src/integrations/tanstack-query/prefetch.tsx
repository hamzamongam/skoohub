import "server-only";
import {
	dehydrate,
	HydrationBoundary,
	type QueryClient,
} from "@tanstack/react-query";
import type { ReactNode } from "react";
import { makeQueryClient } from "./query-client";

/**
 * Runs queries on the server and hands the results to client components
 * below it, so useQuery finds the data at once instead of fetching after load.
 * Render inside <Suspense>: it waits for the queries.
 *
 *   <Prefetch queries={(qc) => [qc.prefetchQuery(serverOrpc.task.getSummary.queryOptions())]}>
 *     <TaskView />
 *   </Prefetch>
 *
 * Use the same input as the client (shared filter builders) or the keys won't
 * match. Failed queries aren't passed down; the client fetches them itself.
 */
export async function Prefetch({
	queries,
	children,
}: {
	queries: (queryClient: QueryClient) => Promise<unknown>[];
	children: ReactNode;
}) {
	const queryClient = makeQueryClient();
	await Promise.all(queries(queryClient));
	return (
		<HydrationBoundary state={dehydrate(queryClient)}>
			{children}
		</HydrationBoundary>
	);
}
