import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { SCHOOL_DEACTIVATION_REASON, TeacherRepository } from "./teacher.repo";

/** A prisma fake whose $transaction runs the callback with the same fake. */
function fakePrisma() {
	const tx = {
		user: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
		session: { deleteMany: vi.fn() },
		teacher: { update: vi.fn().mockResolvedValue({ id: "t1" }) },
	};
	const prisma = {
		...tx,
		teacher: { ...tx.teacher, findFirst: vi.fn(), findMany: vi.fn() },
		$transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
	};
	return { prisma, tx };
}

describe("TeacherRepository", () => {
	it("only finds rows whose account is still a teacher", async () => {
		const { prisma } = fakePrisma();
		const repo = new TeacherRepository(prisma as unknown as PrismaClient);
		await repo.findById("s1", "t1");
		await repo.list("s1");
		expect(prisma.teacher.findFirst.mock.calls[0][0].where).toEqual({
			id: "t1",
			schoolId: "s1",
			user: { role: "teacher" },
		});
		expect(prisma.teacher.findMany.mock.calls[0][0].where).toEqual({
			schoolId: "s1",
			user: { role: "teacher" },
		});
	});

	it("reactivating lifts only the school's own ban", async () => {
		const { prisma, tx } = fakePrisma();
		const repo = new TeacherRepository(prisma as unknown as PrismaClient);
		await repo.setActive("t1", "u1", true);
		expect(tx.user.updateMany).toHaveBeenCalledWith({
			where: { id: "u1", banReason: SCHOOL_DEACTIVATION_REASON },
			data: { banned: false, banReason: null, banExpires: null },
		});
	});

	it("deactivating doesn't overwrite a ban a super admin placed", async () => {
		const { prisma, tx } = fakePrisma();
		const repo = new TeacherRepository(prisma as unknown as PrismaClient);
		await repo.setActive("t1", "u1", false);
		expect(tx.user.updateMany).toHaveBeenCalledWith({
			where: { id: "u1", OR: [{ banned: false }, { banned: null }] },
			data: { banned: true, banReason: SCHOOL_DEACTIVATION_REASON },
		});
		expect(tx.session.deleteMany).toHaveBeenCalledWith({
			where: { userId: "u1" },
		});
	});
});
