import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildAffiliateLink } from "../lib/affiliate-link.ts";
import { getWebhookSecret, isPlaceholderSecret } from "../lib/env.ts";
import { HttpError, toErrorResponse } from "../lib/errors.ts";

describe("http errors", () => {
	it("maps HttpError instances", () => {
		assert.deepEqual(toErrorResponse(new HttpError(404, "Offer not found")), {
			status: 404,
			message: "Offer not found",
		});
	});

	it("maps unauthorized and forbidden messages", () => {
		assert.equal(
			toErrorResponse(new Error("Unauthorized: Invalid user token")).status,
			401,
		);
		assert.equal(
			toErrorResponse(new Error("Forbidden: Company admin access required"))
				.status,
			403,
		);
	});

	it("hides unexpected error details", () => {
		assert.deepEqual(toErrorResponse(new Error("database exploded")), {
			status: 500,
			message: "Internal server error",
		});
	});
});

describe("affiliate links", () => {
	it("builds a whop.com link from the company route", () => {
		assert.equal(
			buildAffiliateLink("acme-co", "user_123"),
			"https://whop.com/acme-co?affiliate=user_123",
		);
	});
});

describe("env helpers", () => {
	it("treats template placeholders as unset", () => {
		assert.equal(isPlaceholderSecret("fallback"), true);
		assert.equal(
			isPlaceholderSecret("get_this_from_the_whop_com_dashboard_under_apps"),
			true,
		);
		assert.equal(isPlaceholderSecret("real-secret"), false);
	});

	it("returns null when the webhook secret is missing", () => {
		const previous = process.env.WHOP_WEBHOOK_SECRET;
		process.env.WHOP_WEBHOOK_SECRET = "";
		assert.equal(getWebhookSecret(), null);
		if (previous === undefined) {
			process.env.WHOP_WEBHOOK_SECRET = "";
		} else {
			process.env.WHOP_WEBHOOK_SECRET = previous;
		}
	});
});
