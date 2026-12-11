/** App identity and locale settings. */
export const appConfig = {
	name: "Skoohub",
	title: "Skoohub - #1 School Management System in Kerala",
	description:
		"Skoohub is the best school management system web application in Kerala, designed to streamline administration, enhance student learning, and improve parent engagement.",
	keywords: [
		"kerala best school management system",
		"school management software kerala",
		"education software",
		"student information system",
		"skoohub",
		"school admin",
		"edtech",
		"malayalam school software",
	],
	/** Business time zone: defines "today" for attendance and due dates. */
	timeZone: "Asia/Kolkata",
	/** Locale for formatting dates; fixed so server and browser render the same text. */
	locale: "en-IN",
} as const;
