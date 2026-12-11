import { createContext } from "@/server/orpc/context";
import { openApiHandler } from "@/server/orpc/open.api.handler";

/**
 * REST (OpenAPI) form of the same procedures, under /api/v1/<path>. Not
 * /api: /api/auth/* belongs to Better Auth, which would shadow auth.login etc.
 */
async function handle(request: Request) {
	const context = createContext(request);
	const { response } = await openApiHandler.handle(request, {
		prefix: "/api/v1",
		context,
	});
	if (response) {
		response.headers.set("Cache-Control", "no-store");
		response.headers.set("x-request-id", context.requestId);
	}
	return response ?? new Response("Not Found", { status: 404 });
}

export {
	handle as DELETE,
	handle as GET,
	handle as HEAD,
	handle as PATCH,
	handle as POST,
	handle as PUT,
};
