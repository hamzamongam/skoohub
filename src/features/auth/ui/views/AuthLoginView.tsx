"use client";

import { useSearchParams } from "next/navigation";
import type { FC } from "react";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import LoginForm from "../components/LoginForm";
import { useLoginForm } from "../hooks/useLoginForm";
import AuthLayout from "../layouts/AuthLayout";

/** Reads ?redirect= so users return to the page they were sent away from. */
const AuthLoginView: FC = () => {
	const redirectUrl = useSearchParams().get("redirect");
	const { form, handleSubmit, isPending } = useLoginForm({ redirectUrl });

	return (
		<AuthLayout>
			<div className="absolute top-4 right-4 z-50">
				<ThemeToggle />
			</div>
			<div className="text-center lg:text-left mb-6">
				<h2 className="text-3xl font-bold tracking-tight text-foreground mb-1">
					Welcome Back
				</h2>
				<p className="text-muted-foreground font-medium">
					Please enter your details to sign in to your account.
				</p>
			</div>
			<LoginForm form={form} onSubmit={handleSubmit} isPending={isPending} />
		</AuthLayout>
	);
};

export default AuthLoginView;
