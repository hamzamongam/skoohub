import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

/** Money in the app's currency (Indian rupees), e.g. "₹1,20,000". */
export function formatMoney(amount: number): string {
	return new Intl.NumberFormat("en-IN", {
		style: "currency",
		currency: "INR",
		maximumFractionDigits: 2,
		minimumFractionDigits: 0,
	}).format(amount);
}
