import { withWhopAppConfig } from "@whop/react/next.config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	eslint: {
		ignoreDuringBuilds: true,
	},
	images: {
		remotePatterns: [
			{ protocol: "https", hostname: "**.whop.com" },
			{ protocol: "https", hostname: "whop.com" },
			{ protocol: "https", hostname: "**.whop.tw" },
		],
	},
};

export default withWhopAppConfig(nextConfig);
