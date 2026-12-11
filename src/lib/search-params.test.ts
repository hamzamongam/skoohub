import { describe, expect, it } from "vitest";
import { readListParams, SEARCH_MAX_LENGTH } from "@/lib/search-params";

describe("readListParams", () => {
	it("trims a long search to the API limit", () => {
		const { search } = readListParams(
			new URLSearchParams({ search: "x".repeat(300) }),
		);
		expect(search).toHaveLength(SEARCH_MAX_LENGTH);
	});

	it("defaults tab, search and page", () => {
		expect(readListParams(new URLSearchParams({ page: "-4" }))).toEqual({
			tab: "all",
			search: "",
			page: 1,
		});
	});
});
