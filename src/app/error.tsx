"use client"; // Error boundaries must be Client Components.

import { ErrorState } from "@/components/common/ErrorState";

/** Errors in public pages (landing, login, register, ...). */
export default function RootError(props: {
	error: unknown;
	retry: () => void;
}) {
	return <ErrorState {...props} />;
}
