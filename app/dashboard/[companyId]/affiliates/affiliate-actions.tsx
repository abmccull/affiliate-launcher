"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface AffiliateActionsProps {
	affiliateId: string;
	companyId: string;
	status: string;
}

export function AffiliateActions({
	affiliateId,
	companyId,
	status,
}: AffiliateActionsProps) {
	const router = useRouter();
	const [loading, setLoading] = useState<"approve" | "reject" | null>(null);
	const [error, setError] = useState<string | null>(null);

	const runAction = async (action: "approve" | "reject") => {
		setLoading(action);
		setError(null);
		try {
			const response = await fetch(`/api/affiliates/${affiliateId}/${action}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ companyId }),
			});
			if (!response.ok) {
				const data = await response.json();
				throw new Error(data.error || `Failed to ${action} affiliate`);
			}
			router.refresh();
		} catch (err) {
			setError(err instanceof Error ? err.message : "An error occurred");
		} finally {
			setLoading(null);
		}
	};

	if (status !== "pending") {
		return null;
	}

	return (
		<div className="flex flex-col items-end gap-2">
			<div className="flex gap-2">
				<button
					type="button"
					onClick={() => runAction("approve")}
					disabled={loading !== null}
					className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-sm font-semibold py-2 px-3 rounded-lg"
				>
					{loading === "approve" ? "Approving..." : "Approve"}
				</button>
				<button
					type="button"
					onClick={() => runAction("reject")}
					disabled={loading !== null}
					className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white text-sm font-semibold py-2 px-3 rounded-lg"
				>
					{loading === "reject" ? "Rejecting..." : "Reject"}
				</button>
			</div>
			{error && <p className="text-sm text-red-600">{error}</p>}
		</div>
	);
}
