import { z } from "zod";

/** Standard success envelope used by every procedure's output schema. */
export const SuccessResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
	z.object({
		success: z.literal(true),
		message: z.string().optional(),
		data: dataSchema,
	});

export const PaginationMetaSchema = z.object({
	total: z.number(),
	page: z.number(),
	totalPages: z.number(),
});

export const SuccessResponseWithPaginationSchema = <T extends z.ZodType>(
	dataSchema: T,
) => SuccessResponseSchema(dataSchema).extend({ meta: PaginationMetaSchema });

export type TPaginationMeta = z.infer<typeof PaginationMetaSchema>;

export type SuccessResponse<T> = {
	success: true;
	message?: string;
	data: T;
};

export type SuccessResponseWithPagination<T> = SuccessResponse<T> & {
	meta: TPaginationMeta;
};

/** Wraps data in the standard success envelope. */
export function toSuccessResponse<T>(
	data: T,
	message = "Action completed successfully",
): SuccessResponse<T> {
	return { success: true, message, data };
}

export function toSuccessResponseWithPagination<T>(
	data: T,
	meta: TPaginationMeta,
	message = "Action completed successfully",
): SuccessResponseWithPagination<T> {
	return { success: true, message, data, meta };
}
