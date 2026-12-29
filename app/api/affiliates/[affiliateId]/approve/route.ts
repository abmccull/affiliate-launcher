import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { notifyApplicationStatus } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { validateCommissionRate } from "@/lib/validation";
import { type NextRequest, NextResponse } from "next/server";

interface RouteParams {
	params: Promise<{
		affiliateId: string;
	}>;
}

/**
 * PUT /api/affiliates/[affiliateId]/approve
 * Approve an affiliate application
 */
export async function PUT(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { affiliateId } = await context.params;
		const body = await request.json();
		const { companyId, experienceId, customRate, tier } = body;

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

		let parsedRate: number | undefined;
		if (customRate !== undefined && customRate !== null && customRate !== "") {
			const rate = validateCommissionRate(customRate, "customRate");
			if (!rate.ok || rate.value === undefined) {
				throw badRequest(rate.error ?? "Invalid customRate");
			}
			parsedRate = rate.value;
		}

		const updatedAffiliate = await prisma.affiliate.update({
			where: { id: affiliateId },
			data: {
				status: "approved",
				approvedAt: new Date(),
				customRate: parsedRate,
				tier: tier ?? "standard",
			},
		});

		if (experienceId) {
			try {
				await notifyApplicationStatus(
					experienceId,
					affiliate.userId,
					"approved",
				);
			} catch (notifError) {
				console.error("Error sending notification:", notifError);
			}
		}

		console.log("[TELEMETRY] affiliate_approved", {
			affiliateId,
			programId: affiliate.programId,
			userId: affiliate.userId,
		});

		return NextResponse.json({ affiliate: updatedAffiliate });
	} catch (error) {
		console.error("Error approving affiliate:", error);
		return jsonError(error);
	}
}
