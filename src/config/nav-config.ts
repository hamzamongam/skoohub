import {
	BookOpen,
	CreditCard,
	GraduationCap,
	LayoutDashboard,
	type LucideIcon,
	School,
	Settings,
	Trophy,
	UserSquare2,
	Users,
} from "lucide-react";
import {
	hasRole,
	PLATFORM_ROLES,
	SCHOOL_ADMIN_ROLES,
	STAFF_ROLES,
	type TUserRole,
} from "./roles";

export interface NavSubItem {
	title: string;
	url: string;
	/** Only these roles see the link. Omit to inherit the parent's roles. */
	roles?: TUserRole[];
}

export interface NavItem {
	title: string;
	url: string;
	icon: LucideIcon;
	/** Only these roles see the item. Omit to show it to everyone. */
	roles?: TUserRole[];
	/** Optional sub-links; the parent renders as a collapsible group. */
	items?: NavSubItem[];
}

/**
 * Sidebar navigation for the dashboard. Hiding a link is cosmetic: protect
 * the page (RoleGuard) and the API (requireRole) too.
 */
export const sidebarMenus: NavItem[] = [
	{ title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
	// Platform management (super admins).
	{
		title: "Schools",
		url: "/dashboard/schools",
		icon: School,
		roles: PLATFORM_ROLES,
	},
	{
		title: "Users",
		url: "/dashboard/users",
		icon: Users,
		roles: PLATFORM_ROLES,
	},
	{
		title: "Academics",
		url: "/dashboard/academics",
		icon: BookOpen,
		roles: STAFF_ROLES,
		items: [
			{
				title: "Sessions",
				url: "/dashboard/academics/sessions",
				roles: SCHOOL_ADMIN_ROLES,
			},
			{ title: "Classes", url: "/dashboard/classes" },
			{
				title: "Subjects",
				url: "/dashboard/academics/subjects",
				roles: SCHOOL_ADMIN_ROLES,
			},
		],
	},
	{
		title: "Students",
		url: "/dashboard/students",
		icon: GraduationCap,
		roles: STAFF_ROLES,
		items: [
			{ title: "All Students", url: "/dashboard/students" },
			{
				title: "Admission",
				url: "/dashboard/students/add",
				roles: SCHOOL_ADMIN_ROLES,
			},
			{ title: "Attendance", url: "/dashboard/students/attendance" },
		],
	},
	{
		title: "Staff",
		url: "/dashboard/staff",
		icon: UserSquare2,
		roles: SCHOOL_ADMIN_ROLES,
		items: [{ title: "Directory", url: "/dashboard/staff" }],
	},
	{
		title: "Examination",
		url: "/dashboard/exams",
		icon: Trophy,
		roles: STAFF_ROLES,
		items: [
			{ title: "Exam Cycles", url: "/dashboard/exams" },
			{ title: "Record Scores", url: "/dashboard/exams/scores" },
		],
	},
	{
		title: "Billing & Fees",
		url: "/dashboard/billing",
		icon: CreditCard,
		roles: SCHOOL_ADMIN_ROLES,
		items: [
			{ title: "Fee Categories", url: "/dashboard/billing/fees" },
			{ title: "Invoices", url: "/dashboard/billing/invoices" },
		],
	},
	// Everyone: their own account (password).
	{ title: "Settings", url: "/dashboard/settings", icon: Settings },
];

/** Menu items (and sub-links) a role may see. */
export function getSidebarMenus(role?: TUserRole | null): NavItem[] {
	return sidebarMenus
		.filter((item) => !item.roles || hasRole(role, item.roles))
		.map((item) => ({
			...item,
			items: item.items?.filter(
				(sub) => !sub.roles || hasRole(role, sub.roles),
			),
		}));
}

/**
 * Breadcrumb labels by path pattern (":id" matches one dynamic segment).
 * Segments without a label are skipped.
 */
const BREADCRUMB_LABELS: Record<string, string> = {
	"/dashboard": "Dashboard",
	"/dashboard/academics": "Academics",
	"/dashboard/academics/sessions": "Sessions",
	"/dashboard/academics/subjects": "Subjects",
	"/dashboard/billing": "Billing & Fees",
	"/dashboard/billing/fees": "Fee Categories",
	"/dashboard/billing/invoices": "Invoices",
	"/dashboard/billing/invoices/:id": "Invoice Details",
	"/dashboard/classes": "Classes",
	"/dashboard/exams": "Exams",
	"/dashboard/exams/scores": "Record Scores",
	"/dashboard/schools": "Schools",
	"/dashboard/schools/:id": "School",
	"/dashboard/settings": "Settings",
	"/dashboard/staff": "Staff",
	"/dashboard/users": "Users",
	"/dashboard/students": "Students",
	"/dashboard/students/add": "Add Student",
	"/dashboard/students/attendance": "Attendance",
	"/dashboard/students/:id": "Student",
	"/dashboard/students/:id/edit": "Edit Student",
};

export interface Breadcrumb {
	label: string;
	href: string;
}

/** Breadcrumb trail for a dashboard pathname. */
export function getBreadcrumbs(pathname: string): Breadcrumb[] {
	const segments = pathname.split("/").filter(Boolean);
	const crumbs: Breadcrumb[] = [];
	const pattern: string[] = [];
	segments.forEach((segment, i) => {
		const href = `/${segments.slice(0, i + 1).join("/")}`;
		const literal = `/${[...pattern, segment].join("/")}`;
		const dynamic = `/${[...pattern, ":id"].join("/")}`;
		if (BREADCRUMB_LABELS[literal]) {
			pattern.push(segment);
			crumbs.push({ label: BREADCRUMB_LABELS[literal], href });
		} else {
			pattern.push(":id");
			if (BREADCRUMB_LABELS[dynamic])
				crumbs.push({ label: BREADCRUMB_LABELS[dynamic], href });
		}
	});
	if (pathname === "/dashboard")
		crumbs.push({ label: "Overview", href: pathname });
	return crumbs;
}
