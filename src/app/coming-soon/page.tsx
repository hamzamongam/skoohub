import type { Metadata } from "next";
import { ComingSoonView } from "@/features/site/ui/views/ComingSoonView";

export const metadata: Metadata = { title: "Coming soon" };

export default function ComingSoonPage() {
	return <ComingSoonView />;
}
