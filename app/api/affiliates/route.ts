import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireProgramForCompany } from "@/lib/scope";
import { type NextRequest, NextResponse } from "next/server";

/**
 * GET /api/affiliates?programId={programId}&companyId={companyId}&status={status}
 * List affiliates for a program
 */
export async function GET(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { searchParams } = new URL(request.url);
		const programId = searchParams.get("programId");
		const companyId = searchParams.get("companyId");
		const status = searchParams.get("status");

		if (!programId || !companyId) {
			throw badRequest("programId and companyId are required");
		}

		await requireCompanyAdmin(companyId, userId);
		await requireProgramForCompany(programId, companyId);

		const affiliates = await prisma.affiliate.findMany({
			where: {
				programId,
				...(status ? { status } : {}),
			},
			include: {
				_count: {
					select: {
						earningsEvents: true,
					},
				},
			},
			orderBy: { appliedAt: "desc" },
		});

		return NextResponse.json({ affiliates });
	} catch (error) {
		console.error("Error fetching affiliates:", error);
		return jsonError(error);
	}
}
