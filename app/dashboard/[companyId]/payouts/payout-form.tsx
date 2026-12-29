"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface PayableAffiliate {
	id: string;
	userId: string;
	pendingAmount: number;
}

interface PayoutFormProps {
	companyId: string;
	programId: string;
	affiliates: PayableAffiliate[];
}

export function PayoutForm({
	companyId,
	programId,
	affiliates,
}: PayoutFormProps) {
	const router = useRouter();
	const [selected, setSelected] = useState<string[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [message, setMessage] = useState<string | null>(null);

	const toggle = (id: string) => {
		setSelected((current) =>
			current.includes(id)
				? current.filter((item) => item !== id)
				: [...current, id],
		);
	};

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		setError(null);
		setMessage(null);

		try {
			const response = await fetch("/api/payouts/process", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					companyId,
					programId,
					affiliateIds: selected,
					currency: "usd",
				}),
			});
			const data = await response.json();
			if (!response.ok) {
				throw new Error(data.error || "Failed to process payouts");
			}
			setMessage(
				`Processed ${data.successCount} payout(s) totaling $${Number(data.totalAmount).toFixed(2)}.`,
			);
			setSelected([]);
			router.refresh();
		} catch (err) {
			setError(err instanceof Error ? err.message : "An error occurred");
		} finally {
			setLoading(false);
		}
	};

	if (affiliates.length === 0) {
		return (
			<p className="text-gray-600 dark:text-gray-400">
				No approved affiliates have pending earnings.
			</p>
		);
	}

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{error && (
				<div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
					{error}
				</div>
			)}
			{message && (
				<div className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-800">
					{message}
				</div>
			)}
			<ul className="space-y-2">
				{affiliates.map((affiliate) => (
					<li key={affiliate.id} className="flex items-center gap-3">
						<input
							id={`affiliate-${affiliate.id}`}
							type="checkbox"
							checked={selected.includes(affiliate.id)}
							onChange={() => toggle(affiliate.id)}
						/>
						<label htmlFor={`affiliate-${affiliate.id}`}>
							{affiliate.userId} — ${affiliate.pendingAmount.toFixed(2)} pending
						</label>
					</li>
				))}
			</ul>
			<button
				type="submit"
				disabled={loading || selected.length === 0}
				className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg"
			>
				{loading ? "Processing..." : "Process selected payouts"}
			</button>
		</form>
	);
}
