import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	buildPayoutIdempotenceKey,
	evaluatePayoutEligibility,
	isSupportedCurrency,
} from "../lib/payouts.ts";

const approvedAffiliate = {
	id: "aff_1",
	programId: "prog_1",
	userId: "user_1",
	status: "approved",
	earningsEvents: [
		{ type: "conversion", amount: 25 },
		{ type: "payout", amount: 10 },
	],
};

describe("payouts", () => {
	it("pays only the unpaid remainder", () => {
		const result = evaluatePayoutEligibility(approvedAffiliate, "prog_1");
		assert.equal(result.ok, true);
		assert.equal(result.pendingAmount, 15);
	});

	it("rejects affiliates from another program", () => {
		const result = evaluatePayoutEligibility(approvedAffiliate, "prog_other");
		assert.equal(result.ok, false);
		assert.equal(result.reason, "Affiliate does not belong to this program");
	});

	it("rejects unapproved affiliates", () => {
		const result = evaluatePayoutEligibility(
			{ ...approvedAffiliate, status: "pending" },
			"prog_1",
		);
		assert.equal(result.ok, false);
		assert.equal(result.reason, "Affiliate is not approved");
	});

	it("rejects missing affiliates", () => {
		const result = evaluatePayoutEligibility(null, "prog_1");
		assert.equal(result.ok, false);
		assert.equal(result.reason, "Affiliate not found");
	});

	it("builds a stable idempotence key", () => {
		assert.equal(
			buildPayoutIdempotenceKey("prog_1", "aff_1", 15, 1),
			"payout:prog_1:aff_1:15.00:1",
		);
	});

	it("accepts usd only", () => {
		assert.equal(isSupportedCurrency("USD"), true);
		assert.equal(isSupportedCurrency("eur"), false);
	});
});
