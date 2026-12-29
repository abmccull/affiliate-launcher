import { requireCompanyAdmin, verifyUserFromHeaders } from "@/lib/access";
import { badRequest, jsonError, notFound } from "@/lib/http";
import { notifyPayoutIssued } from "@/lib/notifications";
import {
	buildPayoutIdempotenceKey,
	evaluatePayoutEligibility,
	isSupportedCurrency,
} from "@/lib/payouts";
import { prisma } from "@/lib/prisma";
import { requireProgramForCompany } from "@/lib/scope";
import { whopSdk } from "@/lib/whop-sdk";
import { type NextRequest, NextResponse } from "next/server";

interface PayoutResult {
	affiliateId: string;
	userId?: string;
	amount?: number;
	success: boolean;
	error?: string;
}

/**
 * POST /api/payouts/process
 * Process batch payouts to selected affiliates
 */
export async function POST(request: NextRequest) {
	try {
		const { userId } = await verifyUserFromHeaders(request.headers);
		const body = await request.json();
		const {
			companyId,
			programId,
			experienceId,
			affiliateIds,
			currency = "usd",
		} = body;

		if (
			!companyId ||
			!programId ||
			!Array.isArray(affiliateIds) ||
			affiliateIds.length === 0
		) {
			throw badRequest("companyId, programId, and affiliateIds are required");
		}

		if (typeof currency !== "string" || !isSupportedCurrency(currency)) {
			throw badRequest("currency must be usd");
		}

		await requireCompanyAdmin(companyId, userId);
		await requireProgramForCompany(programId, companyId);

		const company = await whopSdk.companies.getCompanyLedgerAccount({
			companyId,
		});

		if (!company?.ledgerAccount?.id) {
			throw notFound("Company ledger account not found");
		}

		const ledgerAccountId = company.ledgerAccount.id;
		const transferFee = company.ledgerAccount.transferFee ?? undefined;
		const results: PayoutResult[] = [];
		let successCount = 0;
		let totalAmount = 0;

		for (const affiliateId of affiliateIds) {
			if (typeof affiliateId !== "string") {
				results.push({
					affiliateId: String(affiliateId),
					success: false,
					error: "Invalid affiliate id",
				});
				continue;
			}

			try {
				const affiliate = await prisma.affiliate.findUnique({
					where: { id: affiliateId },
					include: {
						earningsEvents: true,
					},
				});

				const eligibility = evaluatePayoutEligibility(affiliate, programId);
				if (!eligibility.ok || !affiliate) {
					results.push({
						affiliateId,
						success: false,
						error: eligibility.reason ?? "Affiliate is not eligible",
					});
					continue;
				}

				const payoutCount = affiliate.earningsEvents.filter(
					(event) => event.type === "payout",
				).length;

				await whopSdk.payments.payUser({
					amount: eligibility.pendingAmount,
					currency: "usd",
					destinationId: affiliate.userId,
					ledgerAccountId,
					transferFee,
					idempotenceKey: buildPayoutIdempotenceKey(
						programId,
						affiliate.id,
						eligibility.pendingAmount,
						payoutCount,
					),
				});

				await prisma.earningsEvent.create({
					data: {
						affiliateId,
						type: "payout",
						amount: eligibility.pendingAmount,
						currency: "usd",
						sourceRef: `batch_${programId}_${affiliate.id}_${payoutCount + 1}`,
					},
				});

				if (experienceId) {
					try {
						await notifyPayoutIssued(
							experienceId,
							affiliate.userId,
							eligibility.pendingAmount,
							"usd",
						);
					} catch (notifError) {
						console.error("Notification error:", notifError);
					}
				}

				results.push({
					affiliateId,
					userId: affiliate.userId,
					amount: eligibility.pendingAmount,
					success: true,
				});

				successCount++;
				totalAmount += eligibility.pendingAmount;
			} catch (error) {
				console.error(`Error processing payout for ${affiliateId}:`, error);
				results.push({
					affiliateId,
					success: false,
					error: "Payout failed",
				});
			}
		}

		const payoutBatch = await prisma.payoutBatch.create({
			data: {
				programId,
				total: totalAmount,
				count: successCount,
				status: successCount === affiliateIds.length ? "completed" : "partial",
				metadata: { results: JSON.parse(JSON.stringify(results)) },
				processedAt: new Date(),
			},
		});

		console.log("[TELEMETRY] payout_processed", {
			batchId: payoutBatch.id,
			programId,
			successCount,
			totalAmount,
		});

		return NextResponse.json({
			batch: payoutBatch,
			results,
			successCount,
			totalAmount,
		});
	} catch (error) {
		console.error("Error processing payouts:", error);
		return jsonError(error);
	}
}
