"use client";

import {
	BookOpen,
	CalendarRange,
	CheckCircle2,
	ChevronRight,
	Circle,
	GraduationCap,
	Layers,
	Receipt,
	Users,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { TSchoolOverview } from "../../domain/dashboard.schema";

const STEPS: {
	key: keyof TSchoolOverview["setup"];
	title: string;
	description: string;
	icon: React.ElementType;
	url: string;
}[] = [
	{
		key: "session",
		title: "Session",
		description: "Add the academic year",
		icon: CalendarRange,
		url: "/dashboard/academics/sessions",
	},
	{
		key: "classes",
		title: "Classes",
		description: "Create classes and sections",
		icon: Layers,
		url: "/dashboard/classes",
	},
	{
		key: "subjects",
		title: "Subjects",
		description: "List the subjects you teach",
		icon: BookOpen,
		url: "/dashboard/academics/subjects",
	},
	{
		key: "teachers",
		title: "Teachers",
		description: "Invite your teachers",
		icon: Users,
		url: "/dashboard/staff",
	},
	{
		key: "students",
		title: "Students",
		description: "Admit your students",
		icon: GraduationCap,
		url: "/dashboard/students/add",
	},
	{
		key: "fees",
		title: "Fees",
		description: "Set up fee categories",
		icon: Receipt,
		url: "/dashboard/billing/fees",
	},
];

/** Setup checklist from the school's real data; each step opens its page. */
export function SetupProgress({ setup }: { setup: TSchoolOverview["setup"] }) {
	const done = STEPS.filter((step) => setup[step.key]).length;
	const percent = Math.round((done / STEPS.length) * 100);

	return (
		<div className="glass-card overflow-hidden rounded-[2.5rem] border border-primary/20 bg-linear-to-br from-primary/5 via-background to-background p-8 shadow-xl shadow-primary/5">
			<div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
				<div className="space-y-2">
					<p className="text-label-caps text-primary">Setup progress</p>
					<h3 className="text-3xl font-black tracking-tighter">
						Finish setting up your school
					</h3>
					<p className="text-sm font-medium text-muted-foreground">
						{done} of {STEPS.length} steps done.
					</p>
				</div>
				<div
					className="relative flex size-24 items-center justify-center"
					role="img"
					aria-label={`${percent}% complete`}
				>
					<svg className="size-full -rotate-90" aria-hidden="true">
						<circle
							cx="50%"
							cy="50%"
							r="45%"
							className="fill-none stroke-current text-muted/30"
							strokeWidth="8"
						/>
						<circle
							cx="50%"
							cy="50%"
							r="45%"
							className="fill-none stroke-current text-primary transition-all duration-1000 ease-out"
							strokeWidth="8"
							strokeDasharray="283"
							strokeDashoffset={283 - (283 * percent) / 100}
							strokeLinecap="round"
						/>
					</svg>
					<span className="absolute text-2xl font-black tracking-tighter">
						{percent}%
					</span>
				</div>
			</div>

			<div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{STEPS.map((step) => {
					const completed = setup[step.key];
					return (
						<Link
							key={step.key}
							href={step.url}
							className={cn(
								"group flex items-center gap-4 rounded-2xl border p-4 transition-all",
								completed
									? "border-emerald-500/20 bg-emerald-500/5"
									: "border-border bg-background hover:border-primary/30 hover:shadow-md",
							)}
						>
							<span
								className={cn(
									"rounded-xl p-2.5",
									completed
										? "bg-emerald-500/15 text-emerald-600"
										: "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary",
								)}
							>
								<step.icon className="size-5" />
							</span>
							<span className="min-w-0 flex-1">
								<span className="block font-bold">{step.title}</span>
								<span className="block text-xs text-muted-foreground">
									{step.description}
								</span>
							</span>
							{completed ? (
								<CheckCircle2
									className="size-5 text-emerald-600"
									aria-label="Done"
								/>
							) : (
								<>
									<Circle
										className="size-5 text-muted-foreground group-hover:hidden"
										aria-label="To do"
									/>
									<ChevronRight className="hidden size-5 text-primary group-hover:block" />
								</>
							)}
						</Link>
					);
				})}
			</div>
		</div>
	);
}
