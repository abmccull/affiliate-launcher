import { getWebhookSecret } from "@/lib/env";
import { waitUntil } from "@vercel/functions";
import { makeWebhookValidator } from "@whop/api";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest): Promise<Response> {
	const webhookSecret = getWebhookSecret();
	if (!webhookSecret) {
		console.error("[WEBHOOK] WHOP_WEBHOOK_SECRET is not configured");
		return new Response("Webhook secret is not configured", { status: 500 });
	}

	const validateWebhook = makeWebhookValidator({ webhookSecret });

	try {
		const webhookData = await validateWebhook(request);

		if (webhookData.action === "payment.succeeded") {
			const {
				id,
				final_amount,
				amount_after_fees,
				currency,
				user_id,
				metadata,
			} = webhookData.data;

			console.log("[WEBHOOK] payment.succeeded", {
				paymentId: id,
				userId: user_id,
				amount: final_amount,
				currency,
				metadata,
			});

			waitUntil(
				handlePaymentSucceeded(
					id,
					user_id,
					final_amount,
					currency,
					amount_after_fees,
					metadata,
				),
			);
		}

		return new Response("OK", { status: 200 });
	} catch (error) {
		console.error("[WEBHOOK] Error processing webhook:", error);
		return new Response("Invalid webhook", { status: 401 });
	}
}

/**
 * Handle payment.succeeded webhook
 * Conversion tracking is not implemented yet; events are logged only.
 */
async function handlePaymentSucceeded(
	paymentId: string,
	userId: string | null | undefined,
	amount: number,
	currency: string,
	amountAfterFees: number | null | undefined,
	metadata: unknown,
) {
	try {
		const payload =
			metadata && typeof metadata === "object"
				? (metadata as Record<string, unknown>)
				: {};

		if (typeof payload.experienceId === "string") {
			console.log("[WEBHOOK] Affiliate-driven payment detected", {
				paymentId,
				experienceId: payload.experienceId,
				offerId: payload.offerId,
			});
		}

		if (typeof payload.accessPassId === "string") {
			console.log("[WEBHOOK] App subscription payment", {
				paymentId,
				userId,
				accessPassId: payload.accessPassId,
				amountAfterFees,
			});
		}

		console.log("[WEBHOOK] Payment processed successfully", { paymentId });
	} catch (error) {
		console.error("[WEBHOOK] Error in handlePaymentSucceeded:", error);
	}
}
