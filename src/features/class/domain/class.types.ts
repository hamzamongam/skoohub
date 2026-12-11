import type { Prisma } from "@/generated/prisma/client";

export type ClassDbModel = Prisma.ClassGetPayload<{
	include: {
		classTeacher: {
			include: {
				user: true;
			};
		};
		_count: {
			select: {
				students: true;
			};
		};
	};
}>;
