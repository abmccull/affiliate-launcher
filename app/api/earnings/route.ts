import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { summarizeEarnings } from "@/lib/earnings";
import { badRequest, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireProgramForCompany } from "@/lib/scope";
import { type NextRequest, NextResponse } from "next/server";

/**
 * GET /api/earnings?programId={programId}&companyId={companyId}
 * Get aggregated earnings by affiliate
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
			where: { programId },
			include: {
				earningsEvents: {
					where: status
						? {
								type: status === "paid" ? "payout" : "conversion",
							}
						: undefined,
				},
			},
		});

		const earningsByAffiliate = affiliates.map((affiliate) => {
			const totals = summarizeEarnings(affiliate.earningsEvents);
			return {
				affiliateId: affiliate.id,
				userId: affiliate.userId,
				status: affiliate.status,
				tier: affiliate.tier,
				clicks: totals.clicks,
				conversions: totals.conversionsCount,
				pendingAmount: totals.pendingAmount,
				paidAmount: totals.paidAmount,
				totalAmount: totals.totalEarned,
			};
		});

		earningsByAffiliate.sort((a, b) => b.totalAmount - a.totalAmount);

		const totals = {
			totalAffiliates: affiliates.length,
			totalClicks: earningsByAffiliate.reduce((sum, a) => sum + a.clicks, 0),
			totalConversions: earningsByAffiliate.reduce(
				(sum, a) => sum + a.conversions,
				0,
			),
			totalPending: earningsByAffiliate.reduce(
				(sum, a) => sum + a.pendingAmount,
				0,
			),
			totalPaid: earningsByAffiliate.reduce((sum, a) => sum + a.paidAmount, 0),
		};

		return NextResponse.json({
			earningsByAffiliate,
			totals,
		});
	} catch (error) {
		console.error("Error fetching earnings:", error);
		return jsonError(error);
	}
}
