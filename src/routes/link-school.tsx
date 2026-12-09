import { createFileRoute, redirect } from "@tanstack/react-router";
import CreateSchoolView from "@/feature/school/ui/views/CreateSchoolView";

export const Route = createFileRoute("/link-school")({
	beforeLoad({ context, location }) {
		// School setup needs a logged-in (verified) user
		if (!context.session) {
			throw redirect({ to: "/login", search: { redirect: location.href } });
		}
	},
	component: CreateSchoolView,
});
