import {
	type EarningsEventLike,
	calculatePendingAmount,
	roundCurrency,
} from "./earnings";

export interface PayoutAffiliateLike {
	id: string;
	programId: string;
	userId: string;
	status: string;
	earningsEvents: EarningsEventLike[];
}

export interface PayoutEligibility {
	ok: boolean;
	reason?: string;
	pendingAmount: number;
}

export function evaluatePayoutEligibility(
	affiliate: PayoutAffiliateLike | null,
	programId: string,
): PayoutEligibility {
	if (!affiliate) {
		return { ok: false, reason: "Affiliate not found", pendingAmount: 0 };
	}

	if (affiliate.programId !== programId) {
		return {
			ok: false,
			reason: "Affiliate does not belong to this program",
			pendingAmount: 0,
		};
	}

	if (affiliate.status !== "approved") {
		return {
			ok: false,
			reason: "Affiliate is not approved",
			pendingAmount: 0,
		};
	}

	const pendingAmount = roundCurrency(
		calculatePendingAmount(affiliate.earningsEvents),
	);

	if (pendingAmount <= 0) {
		return { ok: false, reason: "No pending earnings", pendingAmount: 0 };
	}

	return { ok: true, pendingAmount };
}

export function buildPayoutIdempotenceKey(
	programId: string,
	affiliateId: string,
	pendingAmount: number,
	payoutCount: number,
): string {
	return `payout:${programId}:${affiliateId}:${pendingAmount.toFixed(2)}:${payoutCount}`;
}

export function isSupportedCurrency(currency: string): boolean {
	return currency.toLowerCase() === "usd";
}
