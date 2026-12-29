import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { summarizeEarnings } from "@/lib/earnings";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { parseOptionalDate, validateCommissionRate } from "@/lib/validation";
import { type NextRequest, NextResponse } from "next/server";

interface RouteParams {
	params: Promise<{
		affiliateId: string;
	}>;
}

/**
 * GET /api/affiliates/[affiliateId]?companyId={companyId}
 * Get affiliate details with earnings
 */
export async function GET(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { affiliateId } = await context.params;
		const { searchParams } = new URL(request.url);
		const companyId = searchParams.get("companyId");

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);

		const affiliate = await prisma.affiliate.findUnique({
			where: { id: affiliateId },
			include: {
				program: true,
				earningsEvents: {
					orderBy: { createdAt: "desc" },
					take: 50,
				},
				_count: {
					select: {
						earningsEvents: true,
					},
				},
			},
		});

		if (!affiliate || affiliate.program.companyId !== companyId) {
			throw notFound("Affiliate not found");
		}

		const earningsSummary = summarizeEarnings(affiliate.earningsEvents);

		return NextResponse.json({ affiliate, earningsSummary });
	} catch (error) {
		console.error("Error fetching affiliate:", error);
		return jsonError(error);
	}
}

/**
 * PUT /api/affiliates/[affiliateId]
 * Update affiliate custom rates, tier, etc.
 */
export async function PUT(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { affiliateId } = await context.params;
		const body = await request.json();
		const { companyId, customRate, tier, rateExpiry } = body;

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);

		const existing = await prisma.affiliate.findUnique({
			where: { id: affiliateId },
			include: { program: true },
		});

		if (!existing || existing.program.companyId !== companyId) {
			throw notFound("Affiliate not found");
		}

		let parsedRate: number | null | undefined;
		if (customRate === null || customRate === "") {
			parsedRate = null;
		} else if (customRate !== undefined) {
			const rate = validateCommissionRate(customRate, "customRate");
			if (!rate.ok || rate.value === undefined) {
				throw badRequest(rate.error ?? "Invalid customRate");
			}
			parsedRate = rate.value;
		}

		const affiliate = await prisma.affiliate.update({
			where: { id: affiliateId },
			data: {
				customRate: parsedRate,
				tier,
				rateExpiry: parseOptionalDate(rateExpiry),
			},
		});

		return NextResponse.json({ affiliate });
	} catch (error) {
		console.error("Error updating affiliate:", error);
		return jsonError(error);
	}
}
