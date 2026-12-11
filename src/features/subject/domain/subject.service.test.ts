import { beforeEach, describe, expect, it, vi } from "vitest";
import { BadRequestError, ConflictError, NotFoundError } from "@/server/errors";
import type { SubjectRow } from "./subject.repo";
import { SubjectService } from "./subject.service";

vi.mock("server-only", () => ({}));

const row = (classSubjects = 0, examSubjects = 0): SubjectRow => ({
	id: "sub1",
	name: "Maths",
	_count: { classSubjects, examSubjects },
});

describe("SubjectService", () => {
	let repo: Record<string, ReturnType<typeof vi.fn>>;
	let service: SubjectService;

	beforeEach(() => {
		repo = {
			list: vi.fn(),
			findById: vi.fn().mockResolvedValue(row()),
			findByName: vi.fn().mockResolvedValue(null),
			create: vi.fn().mockResolvedValue(row()),
			update: vi.fn().mockResolvedValue(row()),
			delete: vi.fn(),
		};
		service = new SubjectService(repo as never);
	});

	it("creates a subject with usage counts", async () => {
		expect(await service.create("s1", "Maths")).toEqual({
			id: "sub1",
			name: "Maths",
			classCount: 0,
			examCount: 0,
		});
	});

	it("refuses a duplicate name", async () => {
		repo.findByName.mockResolvedValue({ id: "x" });
		await expect(service.create("s1", "maths")).rejects.toThrow(ConflictError);
		expect(repo.create).not.toHaveBeenCalled();
	});

	it("renames, allowing the subject's own name", async () => {
		await service.update("s1", "sub1", "Mathematics");
		expect(repo.findByName).toHaveBeenCalledWith("s1", "Mathematics", "sub1");
		expect(repo.update).toHaveBeenCalledWith("sub1", "Mathematics");
	});

	it("deletes an unused subject", async () => {
		await service.delete("s1", "sub1");
		expect(repo.delete).toHaveBeenCalledWith("sub1");
	});

	it("refuses to delete a subject in use", async () => {
		repo.findById.mockResolvedValue(row(2, 1));
		await expect(service.delete("s1", "sub1")).rejects.toThrow(
			'"Maths" is used by 2 class assignments and 1 exam. Remove it there first.',
		);
		await expect(service.delete("s1", "sub1")).rejects.toThrow(BadRequestError);
		expect(repo.delete).not.toHaveBeenCalled();
	});

	it("treats another school's subject as not found", async () => {
		repo.findById.mockResolvedValue(null);
		await expect(service.delete("s1", "other")).rejects.toThrow(NotFoundError);
		expect(repo.findById).toHaveBeenCalledWith("s1", "other");
	});
});
