"use client";

import { useAuth } from "@/features/auth/ui/hooks/useAuth";
import AdminDashboardView from "./AdminDashboardView";
import { PlatformDashboardView } from "./PlatformDashboardView";
import StudentDashboardView from "./StudentDashboardView";
import TeacherDashboardView from "./TeacherDashboardView";

/** Dashboard home: each role gets its own overview. */
export function DashboardHomeView() {
	const { session } = useAuth();
	switch (session.user.role) {
		case "student":
			return <StudentDashboardView />;
		case "teacher":
			return <TeacherDashboardView />;
		case "superAdmin":
			return <PlatformDashboardView />;
		default:
			return <AdminDashboardView />;
	}
}
