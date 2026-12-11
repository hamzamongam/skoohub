import { redirect } from "next/navigation";

/** "Academics" is a menu group; its breadcrumb opens Classes (every staff role). */
export default function AcademicsPage() {
	redirect("/dashboard/classes");
}
