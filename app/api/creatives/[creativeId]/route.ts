import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { type NextRequest, NextResponse } from "next/server";

interface RouteParams {
	params: Promise<{
		creativeId: string;
	}>;
}

/**
 * DELETE /api/creatives/[creativeId]?companyId={companyId}
 * Delete a creative
 */
export async function DELETE(request: NextRequest, context: RouteParams) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const { creativeId } = await context.params;
		const { searchParams } = new URL(request.url);
		const companyId = searchParams.get("companyId");

		if (!companyId) {
			throw badRequest("companyId is required");
		}

		await requireCompanyAdmin(companyId, userId);

		const creative = await prisma.creative.findUnique({
			where: { id: creativeId },
			include: {
				offer: {
					include: {
						program: true,
					},
				},
			},
		});

		if (!creative || creative.offer.program.companyId !== companyId) {
			throw notFound("Creative not found");
		}

		await prisma.creative.delete({
			where: { id: creativeId },
		});

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Error deleting creative:", error);
		return jsonError(error);
	}
}
