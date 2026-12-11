"use client"; // Error boundaries must be Client Components.

import { ErrorState } from "@/components/common/ErrorState";

/** Errors inside the dashboard: the sidebar and navbar stay usable. */
export default function DashboardError(props: {
	error: unknown;
	retry: () => void;
}) {
	return <ErrorState {...props} />;
}
