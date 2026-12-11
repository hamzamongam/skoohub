import type { Metadata } from "next";
import AuthRegisterView from "@/features/auth/ui/views/AuthRegisterView";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
	return <AuthRegisterView />;
}
