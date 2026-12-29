import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { notifyNewOffer } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { requireOfferForCompany } from "@/lib/scope";
import {
	parseOptionalDate,
	validateCommissionRate,
	validateOfferVisibility,
} from "@/lib/validation";
import { type NextRequest, NextResponse } from "next/server";

interface RouteParams {
	params: Promise<{
		offerId: string;
	}>;
}

/**
 * GET /api/offers/[offerId]?companyId={companyId}
 * Get a single offer
 */
export async function GET(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { offerId } = await context.params;
		const { searchParams } = new URL(request.url);
		const companyId = searchParams.get("companyId");

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);

		const offer = await prisma.offer.findUnique({
			where: { id: offerId },
			include: {
				program: true,
				creatives: true,
				_count: {
					select: {
						earningsEvents: true,
					},
				},
			},
		});

		if (!offer || offer.program.companyId !== companyId) {
			throw notFound("Offer not found");
		}

		return NextResponse.json({ offer });
	} catch (error) {
		console.error("Error fetching offer:", error);
		return jsonError(error);
	}
}

/**
 * PUT /api/offers/[offerId]
 * Update an offer
 */
export async function PUT(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { offerId } = await context.params;
		const body = await request.json();
		const {
			companyId,
			name,
			description,
			terms,
			visibility,
			startAt,
			endAt,
			rateOverride,
			isPublished,
			experienceId,
		} = body;

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);
		const existingOffer = await requireOfferForCompany(offerId, companyId);
		const wasPublished = existingOffer.isPublished;

		if (visibility !== undefined) {
			const parsedVisibility = validateOfferVisibility(visibility);
			if (!parsedVisibility.ok) {
				throw badRequest(parsedVisibility.error ?? "Invalid visibility");
			}
		}

		let parsedRate: number | null | undefined;
		if (rateOverride === null || rateOverride === "") {
			parsedRate = null;
		} else if (rateOverride !== undefined) {
			const rate = validateCommissionRate(rateOverride, "rateOverride");
			if (!rate.ok || rate.value === undefined) {
				throw badRequest(rate.error ?? "Invalid rateOverride");
			}
			parsedRate = rate.value;
		}

		const offer = await prisma.offer.update({
			where: { id: offerId },
			data: {
				name,
				description,
				terms,
				visibility,
				startAt: parseOptionalDate(startAt),
				endAt: parseOptionalDate(endAt),
				rateOverride: parsedRate,
				isPublished,
				experienceId,
			},
		});

		if (isPublished && !wasPublished && experienceId) {
			try {
				await notifyNewOffer(experienceId, offer.name, offer.id);
				console.log("[TELEMETRY] offer_published", {
					offerId: offer.id,
					experienceId,
					userId,
				});
			} catch (notifError) {
				console.error("Error sending notification:", notifError);
			}
		}

		return NextResponse.json({ offer });
	} catch (error) {
		console.error("Error updating offer:", error);
		return jsonError(error);
	}
}

/**
 * DELETE /api/offers/[offerId]?companyId={companyId}
 * Delete an offer
 */
export async function DELETE(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { offerId } = await context.params;
		const { searchParams } = new URL(request.url);
		const companyId = searchParams.get("companyId");

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);
		await requireOfferForCompany(offerId, companyId);

		await prisma.offer.delete({
			where: { id: offerId },
		});

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Error deleting offer:", error);
		return jsonError(error);
	}
}
