import Link from "next/link";

export default function Page() {
	return (
		<main className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
			<div className="max-w-3xl mx-auto">
				<div className="text-center mb-12">
					<h1 className="text-4xl font-bold text-gray-900 mb-4">
						Affiliate Launcher
					</h1>
					<p className="text-lg text-gray-600">
						Manage affiliate offers, applications, creatives, earnings, and
						payouts from your Whop dashboard.
					</p>
				</div>

				<div className="space-y-6">
					<section className="bg-white p-6 rounded-lg shadow-md">
						<h2 className="text-xl font-semibold text-gray-900 mb-3">
							Open the app from Whop
						</h2>
						<p className="text-gray-600">
							Install Affiliate Launcher in a Whop company, then open the
							dashboard view as an admin or the experience view as a member.
						</p>
					</section>

					<section className="bg-white p-6 rounded-lg shadow-md">
						<h2 className="text-xl font-semibold text-gray-900 mb-3">
							Local development
						</h2>
						<p className="text-gray-600 mb-4">
							Copy environment variables from the Whop developer dashboard into
							<code className="mx-1">.env.local</code>, then run the database
							migration and development server. See the README for the full
							setup.
						</p>
						<p className="text-gray-600">
							Public product overview:{" "}
							<Link href="/discover" className="text-blue-600 underline">
								/discover
							</Link>
						</p>
					</section>
				</div>
			</div>
		</main>
	);
}
