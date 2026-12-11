import "server-only";
import { SmartCoercionPlugin } from "@orpc/json-schema";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";
import { router } from "@/features/router";
import { onGlobalError } from "./error-handler";

/**
 * Centralized OpenAPI handler for REST-like access to ORPC procedures.
 * Includes global interceptors for error mapping and logging.
 */
export const openApiHandler = new OpenAPIHandler(router, {
	interceptors: [
		onGlobalError, // Centralized domain error mapping
	],
	plugins: [
		new SmartCoercionPlugin({
			schemaConverters: [new ZodToJsonSchemaConverter()],
		}),
		new OpenAPIReferencePlugin({
			schemaConverters: [new ZodToJsonSchemaConverter()],
			specGenerateOptions: {
				info: {
					title: "Skoohub API",
					version: "1.0.0",
				},
				commonSchemas: {
					UndefinedError: { error: "UndefinedError" },
				},
				security: [{ bearerAuth: [] }],
				components: {
					securitySchemes: {
						bearerAuth: {
							type: "http",
							scheme: "bearer",
						},
					},
				},
			},
			docsConfig: {
				authentication: {
					securitySchemes: {
						bearerAuth: {
							token: "better-auth-token",
						},
					},
				},
			},
		}),
	],
});
