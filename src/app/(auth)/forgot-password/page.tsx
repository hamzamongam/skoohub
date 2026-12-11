import type { Metadata } from "next";
import AuthForgotPasswordView from "@/features/auth/ui/views/AuthForgotPasswordView";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
	return <AuthForgotPasswordView />;
}
