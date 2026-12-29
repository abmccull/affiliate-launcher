import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { WhopAppProvider } from "./whop-app-provider";
import "./globals.css";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "Affiliate Launcher",
	description:
		"Affiliate program management for Whop creators: offers, applications, creatives, earnings, and payouts.",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body
				className={`${geistSans.variable} ${geistMono.variable} antialiased`}
			>
				<WhopAppProvider>{children}</WhopAppProvider>
			</body>
		</html>
	);
}
