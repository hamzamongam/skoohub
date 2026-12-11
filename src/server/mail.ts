import "server-only";
import { env } from "@/config/env";
import { logger } from "@/server/logger";

/**
 * Mock Email Service
 * Logs emails to the console for development.
 * Replace with Resend/SendGrid in production.
 */

/**
 * Escapes text for HTML. Email templates include user-entered values (names
 * typed at sign-up); unescaped, anyone could inject links or markup into
 * emails sent under SkooHub's name to any address.
 */
export function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

/** Builds the shared HTML layout for a call-to-action email (all values escaped). */
function actionEmailHtml({
	greeting,
	paragraphs,
	buttonLabel,
	url,
	footer,
}: {
	greeting: string;
	paragraphs: string[];
	buttonLabel: string;
	url: string;
	footer?: string;
}) {
	const href = escapeHtml(url);
	return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>${escapeHtml(greeting)}</h2>
      ${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n      ")}
      <a href="${href}" style="display: inline-block; padding: 12px 24px; background-color: #0070f3; color: white; text-decoration: none; border-radius: 5px;">${escapeHtml(buttonLabel)}</a>
      <p>Or copy this link: ${href}</p>
      ${footer ? `<p>${escapeHtml(footer)}</p>` : ""}
    </div>
  `;
}

interface EmailOptions {
	to: string;
	subject: string;
	html: string;
	text?: string;
}

export const sendEmail = async (options: EmailOptions) => {
	const apiKey = env.RESEND_API_KEY;
	const fromEmail = env.RESEND_FROM;

	if (apiKey) {
		logger.info(
			{
				to: options.to,
				subject: options.subject,
			},
			"📧 Sending email via Resend API",
		);

		try {
			const response = await fetch("https://api.resend.com/emails", {
				method: "POST",
				headers: {
					Authorization: `Bearer ${apiKey}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					from: fromEmail,
					to: [options.to],
					subject: options.subject,
					html: options.html,
					text: options.text,
				}),
			});

			if (!response.ok) {
				const errorData = await response.json().catch(() => ({}));
				logger.error(
					{ errorData, status: response.status },
					"❌ Failed to send email via Resend API",
				);
				throw new Error(
					errorData?.message || `Resend API returned status ${response.status}`,
				);
			}

			const data = await response.json();
			logger.info({ id: data.id }, "📧 Email sent successfully via Resend API");
			return { success: true, id: data.id };
		} catch (error) {
			logger.error({ error }, "❌ Error sending email via Resend API");
			throw error;
		}
	}

	// The logged email includes its link (sign-in, reset and invitation
	// tokens), so never do this in production unless explicitly allowed.
	if (env.NODE_ENV === "production" && !env.EMAIL_LOG_ONLY) {
		logger.error(
			{ subject: options.subject },
			"Email not sent: RESEND_API_KEY is not set",
		);
		throw new Error("Email is not configured (RESEND_API_KEY is not set)");
	}

	logger.info(
		{
			to: options.to,
			subject: options.subject,
		},
		"📧 [Mock Email Service] Sending Email (RESEND_API_KEY is not set)",
	);

	// Log the "Magic Link" or content clearly for the developer
	console.log("\n================ [ MOCK EMAIL ] ================");
	console.log(`To: ${options.to}`);
	console.log(`Subject: ${options.subject}`);
	console.log("------------------------------------------------");
	console.log(options.text || "No text content");
	if (options.html.includes("href=")) {
		// Extract link for convenience?
		const match = options.html.match(/href="([^"]+)"/);
		if (match) {
			console.log("🔗 LINK:", match[1].replace(/&amp;/g, "&"));
		}
	}
	console.log("================================================\n");

	return { success: true };
};

export const sendInvitationEmail = async (
	email: string,
	url: string,
	name?: string,
) => {
	const subject = "Welcome to SkooHub - Set your password";
	const html = actionEmailHtml({
		greeting: `Welcome ${name || "Student"},`,
		paragraphs: [
			"Your account has been created.",
			"Please click the link below to verify your account and set your password:",
		],
		buttonLabel: "Set Password",
		url,
	});
	const text = `Welcome ${name || "Student"},\n\nPlease visit the following link to set your password:\n${url}`;

	return sendEmail({ to: email, subject, html, text });
};

export const sendResetPasswordEmail = async (
	email: string,
	url: string,
	name?: string,
) => {
	const subject = "Reset your password - SkooHub";
	const html = actionEmailHtml({
		greeting: `Hello ${name || "User"},`,
		paragraphs: [
			"We received a request to reset your password.",
			"Click the link below to choose a new password:",
		],
		buttonLabel: "Reset Password",
		url,
		footer:
			"If you did not request a password reset, you can safely ignore this email.",
	});
	const text = `Hello ${name || "User"},\n\nWe received a request to reset your password.\nPlease visit the following link to choose a new password:\n${url}\n\nIf you did not request a password reset, you can safely ignore this email.`;

	return sendEmail({ to: email, subject, html, text });
};

/**
 * Sends the "verify your email" message for a newly registered account.
 */
export const sendVerificationEmail = async (
	email: string,
	url: string,
	name?: string,
) => {
	const subject = "Verify your email - SkooHub";
	const html = actionEmailHtml({
		greeting: `Hello ${name || "User"},`,
		paragraphs: [
			"Thanks for signing up for SkooHub. Please confirm your email address to continue setting up your school.",
		],
		buttonLabel: "Verify Email",
		url,
		footer:
			"If you did not create an account, you can safely ignore this email.",
	});
	const text = `Hello ${name || "User"},\n\nThanks for signing up for SkooHub. Please confirm your email address by visiting:\n${url}\n\nIf you did not create an account, you can safely ignore this email.`;

	return sendEmail({ to: email, subject, html, text });
};
