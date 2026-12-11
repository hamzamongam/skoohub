"use client";

import { useQuery } from "@tanstack/react-query";
import { GraduationCap, School, UserCog, Users } from "lucide-react";
import { SectionCard } from "@/components/base/SectionCard";
import { StatCards } from "@/components/base/StatCards";
import { ErrorState } from "@/components/common/ErrorState";
import { UserAvatar } from "@/components/common/UserAvatar";
import { PageLayout } from "@/components/layouts/page-layout";
import { UserListTable } from "@/features/user/ui/components/UserListTable";
import {
	PAGE_SIZE,
	USER_TABS,
	useUserFilters,
} from "@/features/user/ui/hooks/useUserFilters";
import { CreateUserModal } from "@/features/user/ui/widgets/CreateUserModal";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { formatTimestampDate } from "@/lib/dates";
import { orpc } from "@/server/orpc/client";
import { OnboardingStatusBadge } from "../components/OnboardingStatusBadge";
import { EditSchoolModal } from "../widgets/EditSchoolModal";

// Tabs that make sense inside one school (no "No school" / super admins).
const SCHOOL_USER_TABS = USER_TABS.filter(
	(tab) => tab.value !== "user" && tab.value !== "superAdmin",
);

/** One school for super admins: profile, members and their accounts. */
export function SchoolDetailView({ schoolId }: { schoolId: string }) {
	const { data, isLoading, error, refetch } = useQuery(
		orpc.school.getDetail.queryOptions({ input: { id: schoolId } }),
	);
	const school = data?.data;

	const users = useUserFilters(schoolId);
	const list = usePaginatedList(
		orpc.user.list.queryOptions({ input: users.filter }),
	);

	if (error) return <ErrorState error={error} retry={() => refetch()} />;

	return (
		<PageLayout
			isBack
			title={school?.name ?? "School"}
			subtitle={school ? `/${school.slug}` : undefined}
			actions={
				school && (
					<div className="flex gap-2">
						<CreateUserModal school={school} />
						<EditSchoolModal school={school} />
					</div>
				)
			}
		>
			<div className="space-y-6">
				<StatCards
					cards={[
						{
							key: "users",
							label: "Members",
							value: school?.userCount,
							icon: Users,
							tone: "text-primary bg-primary/10",
						},
						{
							key: "students",
							label: "Students",
							value: school?.usersByRole.student,
							icon: GraduationCap,
							tone: "text-emerald-600 bg-emerald-500/10",
						},
						{
							key: "teachers",
							label: "Teachers",
							value: school?.usersByRole.teacher,
							icon: UserCog,
							tone: "text-amber-600 bg-amber-500/10",
						},
						{
							key: "classes",
							label: "Classes",
							value: school?.classCount,
							icon: School,
							tone: "text-sky-600 bg-sky-500/10",
						},
					]}
				/>

				<div className="grid gap-6 lg:grid-cols-3">
					<SectionCard title="Profile" className="lg:col-span-2">
						{isLoading || !school ? (
							<p className="text-sm text-muted-foreground">Loading…</p>
						) : (
							<dl className="grid gap-4 text-sm sm:grid-cols-2">
								<Detail label="Status">
									<OnboardingStatusBadge status={school.onboardingStatus} />
								</Detail>
								<Detail label="Created">
									{formatTimestampDate(school.createdAt)}
								</Detail>
								<Detail label="Website">
									{school.website ? (
										<a
											href={school.website}
											target="_blank"
											rel="noopener noreferrer"
											className="text-primary hover:underline"
										>
											{school.website}
										</a>
									) : (
										"—"
									)}
								</Detail>
								<Detail label="Last updated">
									{formatTimestampDate(school.updatedAt)}
								</Detail>
								<Detail label="Address" className="sm:col-span-2">
									{school.address || "—"}
								</Detail>
							</dl>
						)}
					</SectionCard>

					<SectionCard
						title="School admins"
						description="Accounts that manage this school"
					>
						{school?.admins.length ? (
							<ul className="space-y-3">
								{school.admins.map((admin) => (
									<li key={admin.id} className="flex items-center gap-3">
										<UserAvatar name={admin.name} />
										<span className="min-w-0">
											<span className="block truncate text-sm font-medium">
												{admin.name}
											</span>
											<span className="block truncate text-xs text-muted-foreground">
												{admin.email}
											</span>
										</span>
									</li>
								))}
							</ul>
						) : (
							<p className="text-sm text-muted-foreground">
								{isLoading ? "Loading…" : "No admin yet."}
							</p>
						)}
					</SectionCard>
				</div>

				<UserListTable
					showSchool={false}
					data={list.items}
					isLoading={list.isLoading}
					tabs={[...SCHOOL_USER_TABS]}
					activeTab={users.tab}
					onTabChange={users.setTab}
					searchValue={users.search}
					onSearchChange={users.setSearch}
					searchPlaceholder="Search this school's users…"
					pageIndex={users.page - 1}
					pageSize={PAGE_SIZE}
					pageCount={list.pageCount}
					onPageChange={(index) => users.setPage(index + 1)}
				/>
			</div>
		</PageLayout>
	);
}

function Detail({
	label,
	className,
	children,
}: {
	label: string;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div className={className}>
			<dt className="text-xs font-medium text-muted-foreground">{label}</dt>
			<dd className="mt-1">{children}</dd>
		</div>
	);
}
