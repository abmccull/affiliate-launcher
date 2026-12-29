import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { requireProgramForCompany } from "@/lib/scope";
import {
	parseOptionalDate,
	validateCommissionRate,
	validateNonEmptyString,
	validateOfferVisibility,
} from "@/lib/validation";
import { type NextRequest, NextResponse } from "next/server";

/**
 * GET /api/offers?programId={programId}&companyId={companyId}
 * List all offers for a program
 */
export async function GET(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { searchParams } = new URL(request.url);
		const programId = searchParams.get("programId");
		const companyId = searchParams.get("companyId");
		const visibility = searchParams.get("visibility");

		if (!programId || !companyId) {
			throw badRequest("programId and companyId are required");
		}

		await requireCompanyAdmin(companyId, userId);
		await requireProgramForCompany(programId, companyId);

		const offers = await prisma.offer.findMany({
			where: {
				programId,
				...(visibility ? { visibility } : {}),
			},
			include: {
				_count: {
					select: {
						creatives: true,
					},
				},
			},
			orderBy: { createdAt: "desc" },
		});

		return NextResponse.json({ offers });
	} catch (error) {
		console.error("Error fetching offers:", error);
		return jsonError(error);
	}
}

/**
 * POST /api/offers
 * Create a new offer
 */
export async function POST(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const body = await request.json();
		const {
			programId,
			companyId,
			experienceId,
			name,
			description,
			terms,
			visibility,
			startAt,
			endAt,
			rateOverride,
		} = body;

		if (!programId || !companyId) {
			throw badRequest("programId and companyId are required");
		}

		const parsedName = validateNonEmptyString(name, "name", 200);
		const parsedDescription = validateNonEmptyString(
			description,
			"description",
			5000,
		);
		if (!parsedName.ok || !parsedName.value) {
			throw badRequest(parsedName.error ?? "name is required");
		}
		if (!parsedDescription.ok || !parsedDescription.value) {
			throw badRequest(parsedDescription.error ?? "description is required");
		}

		await requireCompanyAdmin(companyId, userId);
		await requireProgramForCompany(programId, companyId);

		let parsedRate: number | null = null;
		if (
			rateOverride !== undefined &&
			rateOverride !== null &&
			rateOverride !== ""
		) {
			const rate = validateCommissionRate(rateOverride, "rateOverride");
			if (!rate.ok || rate.value === undefined) {
				throw badRequest(rate.error ?? "Invalid rateOverride");
			}
			parsedRate = rate.value;
		}

		const parsedVisibility =
			visibility === undefined
				? { ok: true as const, value: "public" as const }
				: validateOfferVisibility(visibility);
		if (!parsedVisibility.ok || !parsedVisibility.value) {
			throw badRequest(parsedVisibility.error ?? "Invalid visibility");
		}

		const offer = await prisma.offer.create({
			data: {
				programId,
				experienceId: experienceId || null,
				name: parsedName.value,
				description: parsedDescription.value,
				terms: typeof terms === "string" ? terms : null,
				visibility: parsedVisibility.value,
				startAt: parseOptionalDate(startAt) ?? null,
				endAt: parseOptionalDate(endAt) ?? null,
				rateOverride: parsedRate,
			},
		});

		console.log("[TELEMETRY] offer_created", {
			offerId: offer.id,
			programId,
			userId,
		});

		return NextResponse.json({ offer }, { status: 201 });
	} catch (error) {
		console.error("Error creating offer:", error);
		return jsonError(error);
	}
}
