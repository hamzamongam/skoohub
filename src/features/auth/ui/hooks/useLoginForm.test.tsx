// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Hoist mocks to ensure they are available before the mock factory is executed
const {
	mockMutate,
	mockUseOrpcMutation,
	mockMutationOptions,
	mockReplace,
	mockRefresh,
} = vi.hoisted(() => {
	const mockMutate = vi.fn();
	const mockReplace = vi.fn();
	const mockRefresh = vi.fn();
	const mockUseOrpcMutation = vi.fn().mockReturnValue({
		mutate: mockMutate,
		isPending: false,
	});
	const mockMutationOptions = vi.fn().mockImplementation((opts) => opts);

	return {
		mockMutate,
		mockUseOrpcMutation,
		mockMutationOptions,
		mockReplace,
		mockRefresh,
	};
});

// Mock dependencies
vi.mock("next/navigation", () => ({
	useRouter: () => ({ replace: mockReplace, refresh: mockRefresh }),
}));

vi.mock("@/hooks/useOrpcMutation", () => ({
	useOrpcMutation: mockUseOrpcMutation,
}));

vi.mock("@/server/orpc/client", () => ({
	orpc: {
		auth: {
			login: {
				mutationOptions: mockMutationOptions,
			},
		},
	},
}));

// Import the hook AFTER mocking
import { useLoginForm } from "./useLoginForm";

/** The hook clears the query cache on login, so it needs a QueryClient. */
const wrapper = ({ children }: { children: ReactNode }) => (
	<QueryClientProvider client={new QueryClient()}>
		{children}
	</QueryClientProvider>
);

/** Runs the onSuccess callback the hook passed to mutationOptions. */
const runOnSuccess = async () => {
	const options =
		mockMutationOptions.mock.calls[
			mockMutationOptions.mock.calls.length - 1
		][0];
	await options.onSuccess();
};

describe("useLoginForm", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		// Reset default implementation
		mockUseOrpcMutation.mockReturnValue({
			mutate: mockMutate,
			isPending: false,
		});
	});

	it("initializes form with default values", () => {
		const { result } = renderHook(() => useLoginForm(), { wrapper });

		expect(result.current.form.getValues()).toEqual({
			email: "",
			password: "",
		});
		expect(result.current.isPending).toBe(false);
	});

	it("calls login mutation on submit", async () => {
		const { result } = renderHook(() => useLoginForm(), { wrapper });

		const formData = {
			email: "test@example.com",
			password: "password123",
		};

		await act(async () => {
			result.current.handleSubmit(formData);
		});

		expect(mockMutate).toHaveBeenCalledWith(formData);
	});

	it("handles isPending state", () => {
		// Use mockReturnValue to persist across multiple calls if any
		mockUseOrpcMutation.mockReturnValue({
			mutate: mockMutate,
			isPending: true,
		});

		const { result } = renderHook(() => useLoginForm(), { wrapper });

		expect(result.current.isPending).toBe(true);
	});

	it("goes to the dashboard on success when no redirectUrl is given", async () => {
		renderHook(() => useLoginForm(), { wrapper });
		await runOnSuccess();

		expect(mockReplace).toHaveBeenCalledWith("/dashboard");
		// Server components must re-render with the new session cookie
		expect(mockRefresh).toHaveBeenCalled();
	});

	it("goes to a same-site redirectUrl on success", async () => {
		renderHook(
			() => useLoginForm({ redirectUrl: "/dashboard/students?page=2" }),
			{
				wrapper,
			},
		);
		await runOnSuccess();

		expect(mockReplace).toHaveBeenCalledWith("/dashboard/students?page=2");
	});

	it("ignores an external redirectUrl (open redirect)", async () => {
		renderHook(() => useLoginForm({ redirectUrl: "https://evil.example" }), {
			wrapper,
		});
		await runOnSuccess();

		expect(mockReplace).toHaveBeenCalledWith("/dashboard");
	});
});
