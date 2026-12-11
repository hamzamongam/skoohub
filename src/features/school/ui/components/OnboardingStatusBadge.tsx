import { Badge } from "@/components/ui/badge";
import type { TOnboardingStatus } from "../../domain/school.schema";

/** "Active" once onboarding is done, otherwise "Onboarding". */
export function OnboardingStatusBadge({
	status,
}: {
	status: TOnboardingStatus;
}) {
	return status === "COMPLETED" ? (
		<Badge
			variant="outline"
			className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
		>
			Active
		</Badge>
	) : (
		<Badge
			variant="outline"
			className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
		>
			Onboarding
		</Badge>
	);
}
