"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getBreadcrumbs } from "@/config/nav-config";

/** Breadcrumb trail built from the current path (labels in nav-config.ts). */
const DashboardBreadcrumb = () => {
	const breadcrumbs = getBreadcrumbs(usePathname());

	return (
		<Breadcrumb className="hidden md:block">
			<BreadcrumbList>
				{breadcrumbs.map((crumb, index) => {
					const isLast = index === breadcrumbs.length - 1;
					return (
						<Fragment key={`${crumb.href}-${crumb.label}`}>
							<BreadcrumbItem>
								{isLast ? (
									<BreadcrumbPage className="font-bold text-foreground tracking-tight">
										{crumb.label}
									</BreadcrumbPage>
								) : (
									<BreadcrumbLink
										className="font-medium text-muted-foreground hover:text-primary transition-colors"
										render={<Link href={crumb.href} />}
									>
										{crumb.label}
									</BreadcrumbLink>
								)}
							</BreadcrumbItem>
							{!isLast && <BreadcrumbSeparator />}
						</Fragment>
					);
				})}
			</BreadcrumbList>
		</Breadcrumb>
	);
};

export default DashboardBreadcrumb;
