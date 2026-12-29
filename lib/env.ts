const PLACEHOLDER_VALUES = new Set([
	"",
	"fallback",
	"get_this_from_the_whop_com_dashboard_under_apps",
	"get_this_after_creating_a_webhook_in_the_app_settings_screen",
	"use_the_corresponding_app_id_to_the_secret_api_key",
]);

export function isPlaceholderSecret(value: string | undefined): boolean {
	if (!value) {
		return true;
	}
	return PLACEHOLDER_VALUES.has(value.trim());
}

export function requireEnv(name: string): string {
	const value = process.env[name];
	if (isPlaceholderSecret(value)) {
		throw new Error(`${name} is not configured`);
	}
	return value as string;
}

export function getWhopAppId(): string {
	return process.env.NEXT_PUBLIC_WHOP_APP_ID ?? "";
}

export function getWhopApiKey(): string {
	return process.env.WHOP_API_KEY ?? "";
}

export function getWebhookSecret(): string | null {
	const secret = process.env.WHOP_WEBHOOK_SECRET;
	if (isPlaceholderSecret(secret)) {
		return null;
	}
	return secret ?? null;
}
