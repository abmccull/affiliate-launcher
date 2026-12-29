export const PAYOUT_FREQUENCIES = ["weekly", "monthly"] as const;
export const PROGRAM_STATUSES = ["active", "inactive"] as const;
export const OFFER_VISIBILITIES = ["public", "invite-only", "private"] as const;
export const CREATIVE_TYPES = ["image", "video", "banner", "other"] as const;
export const AFFILIATE_STATUSES = [
	"pending",
	"approved",
	"rejected",
	"banned",
] as const;

export type PayoutFrequency = (typeof PAYOUT_FREQUENCIES)[number];
export type ProgramStatus = (typeof PROGRAM_STATUSES)[number];
export type OfferVisibility = (typeof OFFER_VISIBILITIES)[number];
export type CreativeType = (typeof CREATIVE_TYPES)[number];

export interface ValidationResult<T> {
	ok: boolean;
	value?: T;
	error?: string;
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === "number" && Number.isFinite(value);
}

export function parseNumber(value: unknown): number | null {
	if (isFiniteNumber(value)) {
		return value;
	}
	if (typeof value === "string" && value.trim() !== "") {
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}
	return null;
}

export function validateCommissionRate(
	value: unknown,
	fieldName = "commission rate",
): ValidationResult<number> {
	const parsed = parseNumber(value);
	if (parsed === null) {
		return { ok: false, error: `${fieldName} must be a number` };
	}
	if (parsed < 0 || parsed > 100) {
		return { ok: false, error: `${fieldName} must be between 0 and 100` };
	}
	return { ok: true, value: parsed };
}

export function validateCookieWindow(value: unknown): ValidationResult<number> {
	const parsed = parseNumber(value);
	if (parsed === null || !Number.isInteger(parsed)) {
		return { ok: false, error: "cookieWindow must be an integer" };
	}
	if (parsed < 1 || parsed > 365) {
		return { ok: false, error: "cookieWindow must be between 1 and 365 days" };
	}
	return { ok: true, value: parsed };
}

export function validatePayoutFrequency(
	value: unknown,
): ValidationResult<PayoutFrequency> {
	if (
		typeof value === "string" &&
		(PAYOUT_FREQUENCIES as readonly string[]).includes(value)
	) {
		return { ok: true, value: value as PayoutFrequency };
	}
	return { ok: false, error: "payoutFrequency must be weekly or monthly" };
}

export function validateProgramStatus(
	value: unknown,
): ValidationResult<ProgramStatus> {
	if (
		typeof value === "string" &&
		(PROGRAM_STATUSES as readonly string[]).includes(value)
	) {
		return { ok: true, value: value as ProgramStatus };
	}
	return { ok: false, error: "status must be active or inactive" };
}

export function validateOfferVisibility(
	value: unknown,
): ValidationResult<OfferVisibility> {
	if (
		typeof value === "string" &&
		(OFFER_VISIBILITIES as readonly string[]).includes(value)
	) {
		return { ok: true, value: value as OfferVisibility };
	}
	return {
		ok: false,
		error: "visibility must be public, invite-only, or private",
	};
}

export function validateCreativeType(
	value: unknown,
): ValidationResult<CreativeType> {
	if (
		typeof value === "string" &&
		(CREATIVE_TYPES as readonly string[]).includes(value)
	) {
		return { ok: true, value: value as CreativeType };
	}
	return { ok: false, error: "type must be image, video, banner, or other" };
}

export function validateNonEmptyString(
	value: unknown,
	fieldName: string,
	maxLength = 500,
): ValidationResult<string> {
	if (typeof value !== "string" || value.trim() === "") {
		return { ok: false, error: `${fieldName} is required` };
	}
	if (value.trim().length > maxLength) {
		return {
			ok: false,
			error: `${fieldName} must be ${maxLength} characters or fewer`,
		};
	}
	return { ok: true, value: value.trim() };
}

export interface ProgramInput {
	companyId: string;
	defaultRate: number;
	payoutFrequency: PayoutFrequency;
	cookieWindow: number;
	status: ProgramStatus;
}

export function validateProgramInput(body: {
	companyId?: unknown;
	defaultRate?: unknown;
	payoutFrequency?: unknown;
	cookieWindow?: unknown;
	status?: unknown;
}): ValidationResult<ProgramInput> {
	const companyId = validateNonEmptyString(body.companyId, "companyId", 128);
	if (!companyId.ok || !companyId.value) {
		return { ok: false, error: companyId.error };
	}

	const defaultRate = validateCommissionRate(body.defaultRate, "defaultRate");
	if (!defaultRate.ok || defaultRate.value === undefined) {
		return { ok: false, error: defaultRate.error };
	}

	const payoutFrequency = validatePayoutFrequency(body.payoutFrequency);
	if (!payoutFrequency.ok || !payoutFrequency.value) {
		return { ok: false, error: payoutFrequency.error };
	}

	const cookieWindow =
		body.cookieWindow === undefined
			? { ok: true as const, value: 30 }
			: validateCookieWindow(body.cookieWindow);
	if (!cookieWindow.ok || cookieWindow.value === undefined) {
		return { ok: false, error: cookieWindow.error };
	}

	const status =
		body.status === undefined
			? { ok: true as const, value: "active" as const }
			: validateProgramStatus(body.status);
	if (!status.ok || !status.value) {
		return { ok: false, error: status.error };
	}

	return {
		ok: true,
		value: {
			companyId: companyId.value,
			defaultRate: defaultRate.value,
			payoutFrequency: payoutFrequency.value,
			cookieWindow: cookieWindow.value,
			status: status.value,
		},
	};
}

export function parseOptionalDate(value: unknown): Date | null | undefined {
	if (value === undefined) {
		return undefined;
	}
	if (value === null || value === "") {
		return null;
	}
	if (typeof value !== "string" && !(value instanceof Date)) {
		return undefined;
	}
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? undefined : date;
}
