import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	validateCommissionRate,
	validateCookieWindow,
	validateOfferVisibility,
	validateProgramInput,
} from "../lib/validation.ts";

describe("validation", () => {
	it("accepts a valid program payload", () => {
		const result = validateProgramInput({
			companyId: "biz_123",
			defaultRate: 15,
			payoutFrequency: "monthly",
			cookieWindow: 30,
			status: "active",
		});

		assert.equal(result.ok, true);
		assert.equal(result.value?.defaultRate, 15);
		assert.equal(result.value?.cookieWindow, 30);
	});

	it("rejects commission rates outside 0-100", () => {
		assert.equal(validateCommissionRate(-1).ok, false);
		assert.equal(validateCommissionRate(101).ok, false);
		assert.equal(validateCommissionRate("12.5").ok, true);
	});

	it("rejects invalid cookie windows", () => {
		assert.equal(validateCookieWindow(0).ok, false);
		assert.equal(validateCookieWindow(1.5).ok, false);
		assert.equal(validateCookieWindow(365).ok, true);
	});

	it("rejects unknown offer visibility", () => {
		assert.equal(validateOfferVisibility("secret").ok, false);
		assert.equal(validateOfferVisibility("invite-only").ok, true);
	});

	it("defaults cookie window and status", () => {
		const result = validateProgramInput({
			companyId: "biz_123",
			defaultRate: "10",
			payoutFrequency: "weekly",
		});
		assert.equal(result.ok, true);
		assert.equal(result.value?.cookieWindow, 30);
		assert.equal(result.value?.status, "active");
	});
});
