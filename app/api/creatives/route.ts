import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireOfferForCompany, requireProgramForCompany } from "@/lib/scope";
import { type NextRequest, NextResponse } from "next/server";

/**
 * GET /api/creatives?offerId={offerId}&companyId={companyId}
 * List creatives, optionally filtered by offer
 */
export async function GET(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { searchParams } = new URL(request.url);
		const offerId = searchParams.get("offerId");
		const companyId = searchParams.get("companyId");
		const programId = searchParams.get("programId");

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		if (!offerId && !programId) {
			throw badRequest("offerId or programId is required");
		}

		await requireCompanyAdmin(companyId, userId);

		if (offerId) {
			await requireOfferForCompany(offerId, companyId);
		}
		if (programId) {
			await requireProgramForCompany(programId, companyId);
		}

		const creatives = await prisma.creative.findMany({
			where: {
				...(offerId ? { offerId } : {}),
				offer: {
					program: { companyId },
					...(programId ? { programId } : {}),
				},
			},
			include: {
				offer: {
					select: {
						id: true,
						name: true,
					},
				},
			},
			orderBy: { createdAt: "desc" },
		});

		return NextResponse.json({ creatives });
	} catch (error) {
		console.error("Error fetching creatives:", error);
		return jsonError(error);
	}
}
