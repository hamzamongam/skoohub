
import {
	createFileRoute,
} from "@tanstack/react-router";
import { useAuth } from "@/feature/auth/hooks/useAuth";
import AdminDashboardView from "@/feature/dashboard/ui/views/AdminDashboardView";
import StudentDashboardView from "@/feature/dashboard/ui/views/StudentDashboardView";

export const Route = createFileRoute("/_authed/dashboard/")({
	component: DashboardSwitcher,
	staticData: {
		breadcrumb: "Overview",
	},
});

function DashboardSwitcher() {
	const { session } = useAuth();
	const role = session?.user.role;
	// const user = context.user as any; // Cast to access injected onboardingStatus
	// const [role] = useState<"admin" | "teacher" | "student">("admin");
	// const isShowModal =
	// 	context.user.role === "schoolAdmin" &&
	// 	context.user.onboardingStatus === "PENDING";

	// const showOnboarding =
	// 	session?.user.onboardingStatus === "PENDING" &&
	// 	session?.user.role === "schoolAdmin";

	return (
		<>
			{/* {showOnboarding && (
				<OnboardingModal
					open={true}
					onComplete={() => {
						router.invalidate();
					}}
				/>
			)} */}
			{role === "student" && <StudentDashboardView />}
			{role === "schoolAdmin" && <AdminDashboardView />}
			{/* 
			{role === "teacher" && <TeacherDashboardView />}
			*/}
		</>
	);
}
