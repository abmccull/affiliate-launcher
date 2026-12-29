"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface OfferOption {
	id: string;
	name: string;
}

interface UploadFormProps {
	companyId: string;
	offers: OfferOption[];
}

export function CreativeUploadForm({ companyId, offers }: UploadFormProps) {
	const router = useRouter();
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setLoading(true);
		setError(null);

		const form = event.currentTarget;
		const formData = new FormData(form);
		formData.set("companyId", companyId);

		try {
			const response = await fetch("/api/creatives/upload", {
				method: "POST",
				body: formData,
			});
			const data = await response.json();
			if (!response.ok) {
				throw new Error(data.error || "Failed to upload creative");
			}
			form.reset();
			router.refresh();
		} catch (err) {
			setError(err instanceof Error ? err.message : "An error occurred");
		} finally {
			setLoading(false);
		}
	};

	if (offers.length === 0) {
		return (
			<p className="text-gray-600 dark:text-gray-400">
				Create an offer before uploading creatives.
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
			<div>
				<label htmlFor="offerId" className="block text-sm font-medium mb-1">
					Offer
				</label>
				<select
					id="offerId"
					name="offerId"
					required
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				>
					{offers.map((offer) => (
						<option key={offer.id} value={offer.id}>
							{offer.name}
						</option>
					))}
				</select>
			</div>
			<div>
				<label htmlFor="title" className="block text-sm font-medium mb-1">
					Title
				</label>
				<input
					id="title"
					name="title"
					required
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				/>
			</div>
			<div>
				<label htmlFor="type" className="block text-sm font-medium mb-1">
					Type
				</label>
				<select
					id="type"
					name="type"
					required
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				>
					<option value="image">Image</option>
					<option value="video">Video</option>
					<option value="banner">Banner</option>
					<option value="other">Other</option>
				</select>
			</div>
			<div>
				<label htmlFor="file" className="block text-sm font-medium mb-1">
					File
				</label>
				<input id="file" name="file" type="file" required />
			</div>
			<div>
				<label htmlFor="notes" className="block text-sm font-medium mb-1">
					Notes
				</label>
				<textarea
					id="notes"
					name="notes"
					className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700"
				/>
			</div>
			<button
				type="submit"
				disabled={loading}
				className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg"
			>
				{loading ? "Uploading..." : "Upload creative"}
			</button>
		</form>
	);
}
