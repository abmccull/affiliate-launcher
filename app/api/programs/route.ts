import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { validateProgramInput } from "@/lib/validation";
import { type NextRequest, NextResponse } from "next/server";

/**
 * GET /api/programs?companyId={companyId}
 * Get program for a company
 */
export async function GET(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { searchParams } = new URL(request.url);
		const companyId = searchParams.get("companyId");

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);

		const program = await prisma.program.findUnique({
			where: { companyId },
			include: {
				_count: {
					select: {
						offers: true,
						affiliates: true,
					},
				},
			},
		});

		return NextResponse.json({ program });
	} catch (error) {
		console.error("Error fetching program:", error);
		return jsonError(error);
	}
}

/**
 * POST /api/programs
 * Create or update program for a company
 */
export async function POST(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const body = await request.json();
		const parsed = validateProgramInput(body);

		if (!parsed.ok || !parsed.value) {
			throw badRequest(parsed.error ?? "Invalid program input");
		}

		const { companyId, defaultRate, payoutFrequency, cookieWindow, status } =
			parsed.value;

		await requireCompanyAdmin(companyId, userId);

		const program = await prisma.program.upsert({
			where: { companyId },
			update: {
				defaultRate,
				payoutFrequency,
				cookieWindow,
				status,
			},
			create: {
				companyId,
				defaultRate,
				payoutFrequency,
				cookieWindow,
				status,
			},
		});

		console.log("[TELEMETRY] program_created", {
			programId: program.id,
			companyId,
			userId,
		});

		return NextResponse.json({ program }, { status: 200 });
	} catch (error) {
		console.error("Error creating/updating program:", error);
		return jsonError(error);
	}
}
