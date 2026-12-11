import React from "react";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

// Quiet logger in tests
vi.mock("@/server/logger", () => ({
	logger: {
		info: vi.fn(),
		warn: vi.fn(),
		error: vi.fn(),
		debug: vi.fn(),
	},
}));

// Services receive repositories through their constructors (fakes in tests),
// so the real database client is never needed.
vi.mock("@/db", () => ({ prisma: {} }));

// Better Auth: tests stub the calls they make.
vi.mock("@/server/auth", () => ({
	auth: {
		api: {
			signInEmail: vi.fn(),
			signUpEmail: vi.fn(),
			getSession: vi.fn(),
			requestPasswordReset: vi.fn(),
			verifyEmail: vi.fn(),
			changePassword: vi.fn(),
			signOut: vi.fn(),
			createUser: vi.fn(),
		},
	},
}));

// Next.js navigation for UI tests
vi.mock("next/navigation", () => ({
	useRouter: () => ({
		push: vi.fn(),
		replace: vi.fn(),
		refresh: vi.fn(),
		back: vi.fn(),
	}),
	usePathname: () => "/",
	useSearchParams: () => new URLSearchParams(),
	redirect: vi.fn(),
}));

vi.mock("next/link", () => ({
	default: ({
		children,
		href,
		...props
	}: {
		children: React.ReactNode;
		href: string;
	}) => React.createElement("a", { href, ...props }, children),
}));
