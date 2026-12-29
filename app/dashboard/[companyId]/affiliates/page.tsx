import { getCompanyProgram, requireDashboardAdmin } from "@/lib/dashboard";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { AffiliateActions } from "./affiliate-actions";

export default async function AffiliatesPage({
	params,
}: {
	params: Promise<{ companyId: string }>;
}) {
	const { companyId } = await params;
	const access = await requireDashboardAdmin(companyId);

	if (!access.ok) {
		return <div className="p-8">Access denied</div>;
	}

	const program = await getCompanyProgram(companyId);
	if (!program) {
		return (
			<div className="p-8">
				<p>Please set up your program first.</p>
				<Link href={`/dashboard/${companyId}`} className="text-blue-600">
					Go to Dashboard
				</Link>
			</div>
		);
	}

	const affiliates = await prisma.affiliate.findMany({
		where: { programId: program.id },
		orderBy: { appliedAt: "desc" },
	});

	return (
		<div className="p-8">
			<div className="max-w-7xl mx-auto">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
					Affiliates
				</h1>

				{affiliates.length === 0 ? (
					<div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
						<p className="text-gray-600 dark:text-gray-400">
							No applications yet.
						</p>
					</div>
				) : (
					<div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
						<table className="min-w-full text-left">
							<thead className="bg-gray-50 dark:bg-gray-700">
								<tr>
									<th className="px-4 py-3 text-sm font-semibold">User ID</th>
									<th className="px-4 py-3 text-sm font-semibold">Status</th>
									<th className="px-4 py-3 text-sm font-semibold">Tier</th>
									<th className="px-4 py-3 text-sm font-semibold">Applied</th>
									<th className="px-4 py-3 text-sm font-semibold">Actions</th>
								</tr>
							</thead>
							<tbody>
								{affiliates.map((affiliate) => (
									<tr
										key={affiliate.id}
										className="border-t border-gray-200 dark:border-gray-700"
									>
										<td className="px-4 py-3 font-mono text-sm">
											{affiliate.userId}
										</td>
										<td className="px-4 py-3 capitalize">{affiliate.status}</td>
										<td className="px-4 py-3">
											{affiliate.tier ?? "standard"}
										</td>
										<td className="px-4 py-3">
											{affiliate.appliedAt.toLocaleDateString()}
										</td>
										<td className="px-4 py-3">
											<AffiliateActions
												affiliateId={affiliate.id}
												companyId={companyId}
												status={affiliate.status}
											/>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	);
}
