import { requireExperienceAccess, verifyUserFromHeaders } from "@/lib/access";
import { summarizeEarnings } from "@/lib/earnings";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { type NextRequest, NextResponse } from "next/server";

/**
 * GET /api/affiliates/me/earnings?programId={programId}&experienceId={experienceId}
 * Get current user's affiliate earnings
 */
export async function GET(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { searchParams } = new URL(request.url);
		const programId = searchParams.get("programId");
		const experienceId = searchParams.get("experienceId");

		if (!programId || !experienceId) {
			throw badRequest("programId and experienceId are required");
		}

		await requireExperienceAccess(experienceId, userId);

		const affiliate = await prisma.affiliate.findUnique({
			where: {
				programId_userId: {
					programId,
					userId,
				},
			},
			include: {
				program: true,
				earningsEvents: {
					orderBy: { createdAt: "desc" },
				},
			},
		});

		if (!affiliate) {
			throw notFound("No affiliate record found");
		}

		const totals = summarizeEarnings(affiliate.earningsEvents);
		const summary = {
			clicks: totals.clicks,
			conversionsCount: totals.conversionsCount,
			pendingAmount: totals.pendingAmount,
			paidAmount: totals.paidAmount,
			totalEarned: totals.totalEarned,
			commissionRate: affiliate.customRate ?? affiliate.program.defaultRate,
			tier: affiliate.tier,
			status: affiliate.status,
		};

		return NextResponse.json({
			summary,
			recentEvents: affiliate.earningsEvents.slice(0, 20),
		});
	} catch (error) {
		console.error("Error fetching affiliate earnings:", error);
		return jsonError(error);
	}
}
