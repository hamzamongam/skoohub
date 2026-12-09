import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { type FC, useEffect, useRef } from "react";
import { userQueryOptions } from "@/feature/auth/auth.functions";
import { orpc } from "@/server/orpc/client";

/**
 * Landing page for the link in the verification email.
 * Confirms the token on mount; better-auth then signs the user in,
 * so on success we refresh the session and continue to school setup.
 */
const VerifyEmailView: FC<{ token: string }> = ({ token }) => {
	const router = useRouter();
	const queryClient = useQueryClient();
	const started = useRef(false);

	const { mutate, isPending, isSuccess, isError, error } = useMutation(
		orpc.auth.verifyEmail.mutationOptions({
			onSuccess: async () => {
				// Pull the new session (set by autoSignInAfterVerification) into the router
				await queryClient.refetchQueries({
					queryKey: userQueryOptions().queryKey,
				});
				await router.invalidate();
				await router.navigate({ to: "/link-school", replace: true });
			},
		}),
	);

	useEffect(() => {
		// Tokens are single-use; guard against StrictMode's double effect run
		if (started.current) return;
		started.current = true;
		mutate({ token });
	}, [mutate, token]);

	return (
		<div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
			<div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
				{(isPending || isSuccess) && (
					<>
						<Loader2 className="size-10 animate-spin text-primary" />
						<h1 className="text-2xl font-bold">Verifying your email…</h1>
					</>
				)}
				{isError && (
					<>
						<XCircle className="size-10 text-destructive" />
						<h1 className="text-2xl font-bold">This link didn't work</h1>
						<p className="text-balance text-sm text-muted-foreground">
							{error?.message ||
								"The verification link is invalid or has expired."}
						</p>
						<p className="text-balance text-sm text-muted-foreground">
							Sign in and we'll send you a fresh link.
						</p>
						<Link
							to="/login"
							className="text-sm font-semibold text-primary hover:underline"
						>
							Go to sign in
						</Link>
					</>
				)}
				{!isPending && !isSuccess && !isError && (
					<CheckCircle2 className="size-10 text-primary" />
				)}
			</div>
		</div>
	);
};

export default VerifyEmailView;
