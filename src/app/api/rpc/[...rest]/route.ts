import { RPCHandler } from "@orpc/server/fetch";
import { router } from "@/features/router";
import { createContext } from "@/server/orpc/context";
import { onGlobalError } from "@/server/orpc/error-handler";

const handler = new RPCHandler(router, {
	// Maps AppError / Better Auth / unexpected errors to API responses.
	interceptors: [onGlobalError],
});

async function handle(request: Request) {
	const context = createContext(request);
	const { response } = await handler.handle(request, {
		prefix: "/api/rpc",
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
	handle as PATCH,
	handle as POST,
	handle as PUT,
};
