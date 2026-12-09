import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import VerifyEmailView from "@/feature/auth/ui/views/VerifyEmailView";

export const Route = createFileRoute("/auth/verify-email")({
	validateSearch: z.object({
		token: z.string().min(1),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const { token } = Route.useSearch();
	return <VerifyEmailView token={token} />;
}
