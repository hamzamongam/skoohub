import { Suspense } from "react";
import {
	DashboardLayout,
	NavMenuSkeleton,
	UpgradeCard,
	UserMenuSkeleton,
} from "@/components/layouts/dashboard-layout";
import { SCHOOL_ADMIN_ROLES } from "@/config/roles";
import { requireDashboardSession } from "@/features/auth/domain/auth.functions";
import { NavUser } from "@/features/auth/ui/components/NavUser";
import { RoleNavMenu } from "@/features/auth/ui/components/RoleNavMenu";
import { RoleNavSearch } from "@/features/auth/ui/components/RoleNavSearch";
import { RoleGate } from "@/features/auth/ui/guards/RoleGate";
import { AuthProvider } from "@/features/auth/ui/providers/auth.provider";
import QuickActionMenu from "@/features/dashboard/ui/components/QuickActionMenu";

/**
 * Signed-in area. The session is passed as an unawaited promise: the shell
 * renders at once and session-dependent UI streams in behind <Suspense>.
 * requireDashboardSession() redirects to /login without a session, and to
 * school setup or onboarding when the account isn't ready yet. src/proxy.ts
 * already redirects requests that have no session cookie at all.
 */
export default function Layout({ children }: LayoutProps<"/dashboard">) {
	return (
		<AuthProvider sessionPromise={requireDashboardSession()}>
			<DashboardLayout
				// The menu depends on the role: show a placeholder until the session loads.
				nav={
					<Suspense fallback={<NavMenuSkeleton />}>
						<RoleNavMenu />
					</Suspense>
				}
				search={
					<Suspense fallback={<div className="flex-1" />}>
						<RoleNavSearch />
					</Suspense>
				}
				// School shortcuts (add student, class, ...): school admins only.
				actions={
					<Suspense fallback={null}>
						<RoleGate roles={SCHOOL_ADMIN_ROLES}>
							<QuickActionMenu />
						</RoleGate>
					</Suspense>
				}
				// Plans are bought by a school, so only its admin sees the upgrade card.
				promo={
					<Suspense fallback={null}>
						<RoleGate roles={SCHOOL_ADMIN_ROLES}>
							<UpgradeCard />
						</RoleGate>
					</Suspense>
				}
				userMenu={
					<Suspense fallback={<UserMenuSkeleton />}>
						<NavUser />
					</Suspense>
				}
			>
				{children}
			</DashboardLayout>
		</AuthProvider>
	);
}
