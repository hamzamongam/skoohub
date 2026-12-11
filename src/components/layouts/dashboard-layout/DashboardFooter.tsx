import type { FC } from "react";
import { appConfig } from "@/config/app";

const DashboardFooter: FC = () => {
	return (
		<footer className="p-6 text-center text-xs text-muted-foreground/60 border-t border-border/50 bg-background/20">
			<p className="text-label-caps text-muted-foreground/40 leading-relaxed">
				{/* No year: the shell is prerendered, where new Date() isn't allowed. */}
				© {appConfig.name} School Management System. All rights reserved.
			</p>
		</footer>
	);
};

export default DashboardFooter;
