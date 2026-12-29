import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { notifyNewCreative } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { validateCreativeType, validateNonEmptyString } from "@/lib/validation";
import { whopSdk } from "@/lib/whop-sdk";
import { type NextRequest, NextResponse } from "next/server";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/**
 * POST /api/creatives/upload
 * Upload a creative using Whop's attachment API
 */
export async function POST(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const formData = await request.formData();

		const file = formData.get("file");
		const offerId = formData.get("offerId");
		const companyId = formData.get("companyId");
		const experienceId = formData.get("experienceId");
		const title = formData.get("title");
		const notes = formData.get("notes");
		const type = formData.get("type");

		if (
			!(file instanceof File) ||
			typeof offerId !== "string" ||
			typeof companyId !== "string"
		) {
			throw badRequest(
				"file, offerId, companyId, title, and type are required",
			);
		}

		const parsedTitle = validateNonEmptyString(title, "title", 200);
		const parsedType = validateCreativeType(type);
		if (!parsedTitle.ok || !parsedTitle.value) {
			throw badRequest(parsedTitle.error ?? "title is required");
		}
		if (!parsedType.ok || !parsedType.value) {
			throw badRequest(parsedType.error ?? "Invalid type");
		}

		if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
			throw badRequest("file must be between 1 byte and 10 MB");
		}

		await requireCompanyAdmin(companyId, userId);

		const offer = await prisma.offer.findUnique({
			where: { id: offerId },
			include: { program: true },
		});

		if (!offer || offer.program.companyId !== companyId) {
			throw notFound("Offer not found");
		}

		const uploadResponse = await whopSdk.attachments.uploadAttachment({
			file: new File([await file.arrayBuffer()], file.name, {
				type: file.type,
			}),
			record: "forum_post",
		});

		if (!uploadResponse.directUploadId || !uploadResponse.attachment?.source) {
			throw new Error("Failed to upload file to Whop");
		}

		const creative = await prisma.creative.create({
			data: {
				offerId,
				type: parsedType.value,
				url: uploadResponse.attachment.source.url,
				title: parsedTitle.value,
				notes: typeof notes === "string" ? notes : null,
				metadata: {
					directUploadId: uploadResponse.directUploadId,
					fileName: file.name,
					fileSize: file.size,
					mimeType: file.type,
				},
			},
		});

		if (typeof experienceId === "string" && experienceId) {
			try {
				await notifyNewCreative(experienceId, parsedTitle.value);
			} catch (notifError) {
				console.error("Error sending notification:", notifError);
			}
		}

		console.log("[TELEMETRY] creative_uploaded", {
			creativeId: creative.id,
			offerId,
			type: parsedType.value,
			userId,
		});

		return NextResponse.json({ creative }, { status: 201 });
	} catch (error) {
		console.error("Error uploading creative:", error);
		return jsonError(error);
	}
}
