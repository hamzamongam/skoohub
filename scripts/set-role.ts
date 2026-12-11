// Change a user's role from the command line (there is no UI for this).
//   bun run user:role <email> <role>
//   bun run user:role admin@example.com superAdmin
// Roles: user, student, teacher, schoolAdmin, superAdmin.
// The user must sign out and back in to pick up the new role.
import { UserRole } from "../src/generated/prisma/enums";
import { prisma } from "./prisma";

async function main() {
	const [email, role] = process.argv.slice(2);
	const roles = Object.values(UserRole);
	if (!email || !roles.includes(role as UserRole)) {
		console.error(`Usage: bun run user:role <email> <${roles.join("|")}>`);
		process.exit(1);
	}

	const user = await prisma.user.findUnique({
		where: { email: email.toLowerCase() },
		select: { id: true, role: true },
	});
	if (!user) {
		console.error(`No user with email ${email}. Register first.`);
		process.exit(1);
	}

	await prisma.user.update({
		where: { id: user.id },
		data: { role: role as UserRole },
	});
	// Drop existing sessions so the new role takes effect on next sign-in.
	await prisma.session.deleteMany({ where: { userId: user.id } });
	console.log(`${email}: ${user.role} -> ${role}. Sessions cleared; sign in again.`);
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
