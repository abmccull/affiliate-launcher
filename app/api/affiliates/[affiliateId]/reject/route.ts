import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { notifyApplicationStatus } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { type NextRequest, NextResponse } from "next/server";

interface RouteParams {
	params: Promise<{
		affiliateId: string;
	}>;
}

/**
 * PUT /api/affiliates/[affiliateId]/reject
 * Reject an affiliate application
 */
export async function PUT(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { affiliateId } = await context.params;
		const body = await request.json();
		const { companyId, experienceId } = body;

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);

		const affiliate = await prisma.affiliate.findUnique({
			where: { id: affiliateId },
			include: { program: true },
		});

		if (!affiliate || affiliate.program.companyId !== companyId) {
			throw notFound("Affiliate not found");
		}

		const updatedAffiliate = await prisma.affiliate.update({
			where: { id: affiliateId },
			data: {
				status: "rejected",
				rejectedAt: new Date(),
			},
		});

		if (experienceId) {
			try {
				await notifyApplicationStatus(
					experienceId,
					affiliate.userId,
					"rejected",
				);
			} catch (notifError) {
				console.error("Error sending notification:", notifError);
			}
		}

		console.log("[TELEMETRY] affiliate_rejected", {
			affiliateId,
			programId: affiliate.programId,
		});

		return NextResponse.json({ affiliate: updatedAffiliate });
	} catch (error) {
		console.error("Error rejecting affiliate:", error);
		return jsonError(error);
	}
}
