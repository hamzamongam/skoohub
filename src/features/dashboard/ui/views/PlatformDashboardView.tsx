"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SectionCard } from "@/components/base/SectionCard";
import { UserAvatar } from "@/components/common/UserAvatar";
import { PageLayout } from "@/components/layouts/page-layout";
import { ROLE_LABELS, ROLES } from "@/config/roles";
import { OnboardingStatusBadge } from "@/features/school/ui/components/OnboardingStatusBadge";
import { SchoolStats } from "@/features/school/ui/widgets/SchoolStats";
import { UserStats } from "@/features/user/ui/widgets/UserStats";
import { formatTimestampDate } from "@/lib/dates";
import { orpc } from "@/server/orpc/client";

/** Newest schools; same input as the schools page so the cache is shared. */
const RECENT_SCHOOLS = { page: 1, limit: 5 };

/** Super admin home: platform totals, newest schools, users by role. */
export function PlatformDashboardView() {
	const { data: recent } = useQuery(
		orpc.school.list.queryOptions({ input: RECENT_SCHOOLS }),
	);
	const { data: users } = useQuery(orpc.user.stats.queryOptions());

	return (
		<PageLayout
			title="Platform overview"
			subtitle="All schools and accounts on Skoohub"
		>
			<div className="space-y-6">
				<SchoolStats />
				<UserStats />

				<div className="grid gap-6 lg:grid-cols-3">
					<SectionCard
						title="Newest schools"
						className="lg:col-span-2"
						action={
							<Link
								href="/dashboard/schools"
								className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
							>
								All schools <ArrowRight className="size-4" />
							</Link>
						}
					>
						{recent?.data.length ? (
							<ul className="divide-y divide-border/60">
								{recent.data.map((school) => (
									<li key={school.id}>
										<Link
											href={`/dashboard/schools/${school.id}`}
											className="flex items-center gap-3 py-3 hover:text-primary"
										>
											<UserAvatar
												name={school.name}
												className="size-9 rounded-xl"
											/>
											<span className="min-w-0 flex-1">
												<span className="block truncate text-sm font-medium">
													{school.name}
												</span>
												<span className="block text-xs text-muted-foreground">
													{formatTimestampDate(school.createdAt)} ·{" "}
													{school.userCount} members
												</span>
											</span>
											<OnboardingStatusBadge status={school.onboardingStatus} />
										</Link>
									</li>
								))}
							</ul>
						) : (
							<p className="text-sm text-muted-foreground">
								{recent ? "No schools yet." : "Loading…"}
							</p>
						)}
					</SectionCard>

					<SectionCard
						title="Users by role"
						action={
							<Link
								href="/dashboard/users"
								className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
							>
								Manage <ArrowRight className="size-4" />
							</Link>
						}
					>
						<ul className="space-y-3">
							{ROLES.map((role) => (
								<li key={role}>
									<Link
										href={`/dashboard/users?tab=${role}`}
										className="flex items-center justify-between text-sm hover:text-primary"
									>
										<span>{ROLE_LABELS[role]}</span>
										<span className="font-semibold tabular-nums">
											{users?.data.byRole[role] ?? "–"}
										</span>
									</Link>
								</li>
							))}
						</ul>
						{users && (
							<p className="mt-4 text-xs text-muted-foreground">
								{users.data.newLast7Days} new in the last 7 days
							</p>
						)}
					</SectionCard>
				</div>
			</div>
		</PageLayout>
	);
}
