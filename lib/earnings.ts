export type EarningsEventType = "click" | "conversion" | "payout";

export interface EarningsEventLike {
	type: string;
	amount: number;
}

export interface EarningsSummary {
	clicks: number;
	conversionsCount: number;
	payoutsCount: number;
	pendingAmount: number;
	paidAmount: number;
	totalEarned: number;
}

function sumAmounts(
	events: EarningsEventLike[],
	type: EarningsEventType,
): number {
	return events
		.filter((event) => event.type === type)
		.reduce((sum, event) => sum + event.amount, 0);
}

/**
 * Pending commission is conversions minus payouts already recorded.
 * Never treat historical conversions as still unpaid after a payout.
 */
export function calculatePendingAmount(events: EarningsEventLike[]): number {
	const pending =
		sumAmounts(events, "conversion") - sumAmounts(events, "payout");
	return pending > 0 ? pending : 0;
}

export function summarizeEarnings(
	events: EarningsEventLike[],
): EarningsSummary {
	const clicks = events.filter((event) => event.type === "click").length;
	const conversionsCount = events.filter(
		(event) => event.type === "conversion",
	).length;
	const payoutsCount = events.filter((event) => event.type === "payout").length;
	const paidAmount = sumAmounts(events, "payout");
	const pendingAmount = calculatePendingAmount(events);

	return {
		clicks,
		conversionsCount,
		payoutsCount,
		pendingAmount,
		paidAmount,
		totalEarned: pendingAmount + paidAmount,
	};
}

export function roundCurrency(amount: number): number {
	return Math.round(amount * 100) / 100;
}
