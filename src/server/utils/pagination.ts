/** The subset of a Prisma model delegate that paginate() needs. */
export interface PaginatableDelegate<T, TWhere, TOrderBy> {
	findMany(args: {
		where?: TWhere;
		orderBy?: TOrderBy;
		skip?: number;
		take?: number;
	}): Promise<T[]>;
	count(args: { where?: TWhere }): Promise<number>;
}

export interface PaginateOptions {
	page?: number;
	limit?: number;
}

export interface PaginatedResult<T> {
	items: T[];
	total: number;
	page: number;
	totalPages: number;
}

/**
 * Runs a paginated findMany and a count in parallel.
 * @example paginate(prisma.task, { page, limit }, { where, orderBy })
 */
export async function paginate<T, TWhere, TOrderBy>(
	model: PaginatableDelegate<T, TWhere, TOrderBy>,
	options: PaginateOptions,
	args: { where?: TWhere; orderBy?: TOrderBy } = {},
): Promise<PaginatedResult<T>> {
	const page = Math.max(1, options.page ?? 1);
	const limit = Math.max(1, options.limit ?? 10);

	const [items, total] = await Promise.all([
		model.findMany({ ...args, skip: (page - 1) * limit, take: limit }),
		model.count({ where: args.where }),
	]);

	return { items, total, page, totalPages: Math.ceil(total / limit) };
}
