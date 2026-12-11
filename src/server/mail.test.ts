import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Send through the "Resend" path so the outgoing HTML can be inspected.
// Mutable so the tests without an API key below can change it.
const DEFAULT_ENV = {
	NODE_ENV: "test",
	RESEND_API_KEY: "test-key" as string | undefined,
	RESEND_FROM: "SkooHub <test@example.com>",
	EMAIL_LOG_ONLY: false,
};
const mockEnv = vi.hoisted(() => ({}) as Record<string, unknown>);
vi.mock("@/config/env", () => ({ env: mockEnv }));

import {
	escapeHtml,
	sendInvitationEmail,
	sendResetPasswordEmail,
	sendVerificationEmail,
} from "./mail";

const ATTACK = '</h2><a href="https://evil.example">Your account is locked</a>';

describe("mail", () => {
	const fetchMock = vi.fn();

	beforeEach(() => {
		Object.assign(mockEnv, DEFAULT_ENV);
		fetchMock.mockReset().mockResolvedValue({
			ok: true,
			json: async () => ({ id: "email-1" }),
		});
		vi.stubGlobal("fetch", fetchMock);
	});
	afterEach(() => vi.unstubAllGlobals());

	/** HTML body of the last email sent. */
	const sentHtml = (): string =>
		JSON.parse(fetchMock.mock.calls.at(-1)?.[1].body).html;

	it("escapes HTML special characters", () => {
		expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
			"&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
		);
	});

	it.each([
		["verification", sendVerificationEmail],
		["invitation", sendInvitationEmail],
		["reset", sendResetPasswordEmail],
	])(
		"does not let a user-entered name inject markup into the %s email",
		async (_, send) => {
			await send("victim@example.com", "https://app.example/x?token=t", ATTACK);

			const html = sentHtml();
			expect(html).not.toContain('<a href="https://evil.example">');
			expect(html).toContain(
				"&lt;/h2&gt;&lt;a href=&quot;https://evil.example&quot;&gt;",
			);
			// The real link is still there, with & escaped as HTML requires
			expect(html).toContain('href="https://app.example/x?token=t"');
		},
	);

	describe("without RESEND_API_KEY", () => {
		let log: ReturnType<typeof vi.spyOn>;
		beforeEach(() => {
			mockEnv.RESEND_API_KEY = undefined;
			log = vi.spyOn(console, "log").mockImplementation(() => {});
		});
		afterEach(() => log.mockRestore());

		/** Everything written with console.log, as one string. */
		const logged = () => log.mock.calls.flat().join(" ");

		it("prints the email and its link in development", async () => {
			mockEnv.NODE_ENV = "development";
			await sendInvitationEmail("a@example.com", "https://app/x?token=t1", "A");
			expect(logged()).toContain("https://app/x?token=t1");
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("refuses to send in production and never logs the link", async () => {
			mockEnv.NODE_ENV = "production";
			await expect(
				sendInvitationEmail("a@example.com", "https://app/x?token=t1", "A"),
			).rejects.toThrow("RESEND_API_KEY");
			expect(logged()).not.toContain("token=t1");
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("prints in production only with EMAIL_LOG_ONLY=true", async () => {
			mockEnv.NODE_ENV = "production";
			mockEnv.EMAIL_LOG_ONLY = true;
			await sendInvitationEmail("a@example.com", "https://app/x?token=t1", "A");
			expect(logged()).toContain("https://app/x?token=t1");
		});
	});
});
