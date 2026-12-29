import { headers } from "next/headers";
import { prisma } from "./prisma";
import { whopSdk } from "./whop-sdk";

export async function requireDashboardAdmin(companyId: string) {
	const headersList = await headers();
	const { userId } = await whopSdk.verifyUserToken(headersList);
	const accessResult = await whopSdk.access.checkIfUserHasAccessToCompany({
		userId,
		companyId,
	});

	if (!accessResult.hasAccess || accessResult.accessLevel !== "admin") {
		return { ok: false as const, userId };
	}

	return { ok: true as const, userId };
}

export async function getCompanyProgram(companyId: string) {
	return prisma.program.findUnique({
		where: { companyId },
	});
}
