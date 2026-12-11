"use client";

import type { FC, ReactNode } from "react";
import { ThemeToggle } from "@/components/common/ThemeToggle";

/** Top bar. `search`, `actions` and `userMenu` are slots filled by the app layout. */
const Navbar: FC<{
	search?: ReactNode;
	actions?: ReactNode;
	userMenu?: ReactNode;
}> = ({ search, actions, userMenu }) => {
	return (
		<div className="flex flex-1 items-center justify-between gap-4">
			{search ?? <div className="flex-1" />}

			<div className="flex items-center gap-3">
				{actions}
				<ThemeToggle />

				<div className="h-8 w-px bg-border mx-2" />

				{userMenu}
			</div>
		</div>
	);
};

export default Navbar;
