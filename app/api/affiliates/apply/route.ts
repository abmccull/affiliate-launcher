import { requireExperienceAccess, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { whopSdk } from "@/lib/whop-sdk";
import { type NextRequest, NextResponse } from "next/server";

/**
 * POST /api/affiliates/apply
 * Apply to become an affiliate
 */
export async function POST(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const body = await request.json();
		const { programId, experienceId } = body;

		if (!programId || !experienceId) {
			throw badRequest("programId and experienceId are required");
		}

		await requireExperienceAccess(experienceId, userId);

		const program = await prisma.program.findUnique({
			where: { id: programId },
		});

		if (!program || program.status !== "active") {
			throw badRequest("Program not found or inactive");
		}

		const experience = await whopSdk.experiences.getExperience({
			experienceId,
		});

		if (
			!experience?.company?.id ||
			experience.company.id !== program.companyId
		) {
			throw badRequest("Experience does not belong to this program");
		}

		const existing = await prisma.affiliate.findUnique({
			where: {
				programId_userId: {
					programId,
					userId,
				},
			},
		});

		if (existing) {
			return NextResponse.json(
				{
					error: "Already applied to this program",
					affiliate: existing,
				},
				{ status: 400 },
			);
		}

		const affiliate = await prisma.affiliate.create({
			data: {
				programId,
				userId,
				status: "pending",
			},
		});

		console.log("[TELEMETRY] affiliate_applied", {
			affiliateId: affiliate.id,
			programId,
			userId,
		});

		return NextResponse.json({ affiliate }, { status: 201 });
	} catch (error) {
		console.error("Error applying as affiliate:", error);
		return jsonError(error);
	}
}
