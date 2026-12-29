"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface OfferFormValues {
	name: string;
	description: string;
	terms: string;
	visibility: string;
	rateOverride: string;
}

interface OfferFormProps {
	companyId: string;
	programId: string;
	offerId?: string;
	initialValues?: Partial<OfferFormValues> & { isPublished?: boolean };
}

export function OfferForm({
	companyId,
	programId,
	offerId,
	initialValues,
}: OfferFormProps) {
	const router = useRouter();
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [formData, setFormData] = useState<OfferFormValues>({
		name: initialValues?.name ?? "",
		description: initialValues?.description ?? "",
		terms: initialValues?.terms ?? "",
		visibility: initialValues?.visibility ?? "public",
		rateOverride: initialValues?.rateOverride ?? "",
	});
	const [isPublished, setIsPublished] = useState(
		initialValues?.isPublished ?? false,
	);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		setError(null);

		try {
			const payload = {
				companyId,
				programId,
				...formData,
				rateOverride: formData.rateOverride || null,
				isPublished,
			};

			const response = await fetch(
				offerId ? `/api/offers/${offerId}` : "/api/offers",
				{
					method: offerId ? "PUT" : "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(payload),
				},
			);
			const data = await response.json();
			if (!response.ok) {
				throw new Error(data.error || "Failed to save offer");
			}
			router.push(`/dashboard/${companyId}/offers`);
			router.refresh();
		} catch (err) {
			setError(err instanceof Error ? err.message : "An error occurred");
		} finally {
			setLoading(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{error && (
				<div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
					{error}
				</div>
			)}
			<div>
				<label htmlFor="name" className="block text-sm font-medium mb-1">
					Name
				</label>
				<input
					id="name"
					required
					value={formData.name}
					onChange={(event) =>
						setFormData({ ...formData, name: event.target.value })
					}
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				/>
			</div>
			<div>
				<label htmlFor="description" className="block text-sm font-medium mb-1">
					Description
				</label>
				<textarea
					id="description"
					required
					value={formData.description}
					onChange={(event) =>
						setFormData({ ...formData, description: event.target.value })
					}
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				/>
			</div>
			<div>
				<label htmlFor="terms" className="block text-sm font-medium mb-1">
					Terms
				</label>
				<textarea
					id="terms"
					value={formData.terms}
					onChange={(event) =>
						setFormData({ ...formData, terms: event.target.value })
					}
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				/>
			</div>
			<div>
				<label htmlFor="visibility" className="block text-sm font-medium mb-1">
					Visibility
				</label>
				<select
					id="visibility"
					value={formData.visibility}
					onChange={(event) =>
						setFormData({ ...formData, visibility: event.target.value })
					}
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				>
					<option value="public">Public</option>
					<option value="invite-only">Invite only</option>
					<option value="private">Private</option>
				</select>
			</div>
			<div>
				<label
					htmlFor="rateOverride"
					className="block text-sm font-medium mb-1"
				>
					Commission override (%)
				</label>
				<input
					id="rateOverride"
					type="number"
					min="0"
					max="100"
					step="0.1"
					value={formData.rateOverride}
					onChange={(event) =>
						setFormData({ ...formData, rateOverride: event.target.value })
					}
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				/>
			</div>
			{offerId && (
				<label className="flex items-center gap-2">
					<input
						type="checkbox"
						checked={isPublished}
						onChange={(event) => setIsPublished(event.target.checked)}
					/>
					Published
				</label>
			)}
			<button
				type="submit"
				disabled={loading}
				className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg"
			>
				{loading ? "Saving..." : offerId ? "Save offer" : "Create offer"}
			</button>
		</form>
	);
}
