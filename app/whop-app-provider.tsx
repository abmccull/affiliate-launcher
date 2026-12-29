"use client";

import { WhopApp } from "@whop/react/components";

export function WhopAppProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const appId = process.env.NEXT_PUBLIC_WHOP_APP_ID;

	// WhopApp initializes the iframe SDK during render and throws when the
	// public app id is missing. Public pages still need to prerender in that case.
	if (!appId) {
		return children;
	}

	return <WhopApp sdkOptions={{ appId }}>{children}</WhopApp>;
}
