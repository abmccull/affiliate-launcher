"use client";

export default function ExperienceError({
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<div className="flex min-h-[50vh] items-center justify-center p-8">
			<div className="max-w-lg text-center">
				<h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
					Affiliate portal unavailable
				</h1>
				<p className="text-gray-600 dark:text-gray-400 mb-6">
					Open this page from a Whop experience so the app can verify your
					membership. If you are developing locally, use the Whop dev proxy.
				</p>
				<button
					type="button"
					onClick={reset}
					className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg"
				>
					Try again
				</button>
			</div>
		</div>
	);
}
