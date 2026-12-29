import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	calculatePendingAmount,
	roundCurrency,
	summarizeEarnings,
} from "../lib/earnings.ts";

describe("earnings", () => {
	it("counts clicks, conversions, and payouts", () => {
		const summary = summarizeEarnings([
			{ type: "click", amount: 0 },
			{ type: "click", amount: 0 },
			{ type: "conversion", amount: 12.5 },
			{ type: "conversion", amount: 7.5 },
			{ type: "payout", amount: 10 },
		]);

		assert.equal(summary.clicks, 2);
		assert.equal(summary.conversionsCount, 2);
		assert.equal(summary.payoutsCount, 1);
		assert.equal(summary.paidAmount, 10);
		assert.equal(summary.pendingAmount, 10);
		assert.equal(summary.totalEarned, 20);
	});

	it("does not treat paid conversions as still pending", () => {
		assert.equal(
			calculatePendingAmount([
				{ type: "conversion", amount: 40 },
				{ type: "payout", amount: 40 },
			]),
			0,
		);
	});

	it("never returns a negative pending balance", () => {
		assert.equal(
			calculatePendingAmount([
				{ type: "conversion", amount: 5 },
				{ type: "payout", amount: 9 },
			]),
			0,
		);
	});

	it("rounds currency to cents", () => {
		assert.equal(roundCurrency(10.126), 10.13);
	});
});
