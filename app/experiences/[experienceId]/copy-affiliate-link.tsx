"use client";

import { useState } from "react";

interface CopyAffiliateLinkProps {
	href: string;
}

export function CopyAffiliateLink({ href }: CopyAffiliateLinkProps) {
	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(href);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2000);
		} catch (error) {
			console.error("Failed to copy affiliate link:", error);
		}
	};

	return (
		<div className="flex gap-2">
			<label className="sr-only" htmlFor="affiliate-link">
				Your affiliate link
			</label>
			<input
				id="affiliate-link"
				type="text"
				value={href}
				readOnly
				className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white"
			/>
			<button
				type="button"
				onClick={handleCopy}
				className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold transition"
			>
				{copied ? "Copied" : "Copy"}
			</button>
		</div>
	);
}
