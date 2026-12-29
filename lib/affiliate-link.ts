/**
 * Build a public affiliate URL from a Whop company route.
 * Company records expose `route`, not `vanityUrl`.
 */
export function buildAffiliateLink(
	companyRoute: string,
	userId: string,
	origin = "https://whop.com",
): string {
	const trimmedRoute = companyRoute.replace(/^\/+|\/+$/g, "");
	const url = new URL(`/${trimmedRoute}`, origin);
	url.searchParams.set("affiliate", userId);
	return url.toString();
}
