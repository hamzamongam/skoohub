import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed")({
	async beforeLoad({ context, location }) {
		if (!context.session) {
			throw redirect({
				to: "/login",
				search: {
					redirect: location.href,
				},
			});
		}

		// A verified account with no school yet ("user" role) must set one up first
		if (context.session.user.role === "user") {
			throw redirect({ to: "/link-school" });
		}

		if (
			context.session.user.role === "schoolAdmin" &&
			context.session.user.onboardingStatus === "PENDING"
		) {
			throw redirect({
				to: "/onboarding",
			});
		}
	},
});
