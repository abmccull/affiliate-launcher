import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireProgramForCompany } from "@/lib/scope";
import { type NextRequest, NextResponse } from "next/server";

/**
 * GET /api/payouts?programId={programId}&companyId={companyId}
 * Get payout batch history
 */
export async function GET(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { searchParams } = new URL(request.url);
		const programId = searchParams.get("programId");
		const companyId = searchParams.get("companyId");

		if (!programId || !companyId) {
			throw badRequest("programId and companyId are required");
		}

		await requireCompanyAdmin(companyId, userId);
		await requireProgramForCompany(programId, companyId);

		const batches = await prisma.payoutBatch.findMany({
			where: { programId },
			orderBy: { runAt: "desc" },
			take: 50,
		});

		return NextResponse.json({ batches });
	} catch (error) {
		console.error("Error fetching payouts:", error);
		return jsonError(error);
	}
}
