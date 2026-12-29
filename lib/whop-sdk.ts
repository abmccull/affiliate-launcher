import { WhopServerSdk } from "@whop/api";
import { getWhopApiKey, getWhopAppId } from "./env";

/**
 * Whop Server SDK instance for making API calls
 * Configure appId and appApiKey from environment variables
 * Use .withUser() and .withCompany() for context-specific calls
 */
export const whopSdk = WhopServerSdk({
	appId: getWhopAppId() || "missing-app-id",
	appApiKey: getWhopApiKey() || "missing-api-key",
});
