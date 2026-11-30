import { createFileRoute, } from "@tanstack/react-router";
import { AuthRegisterView } from "@/feature/auth/ui/views";

export const Route = createFileRoute("/register")({
	component: AuthRegisterView,
});
