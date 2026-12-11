import type { Prisma } from "@/generated/prisma/client";

export type StudentModel = Prisma.StudentProfileGetPayload<{
	include: {
		user: true;
		class: true;
	};
}>;
