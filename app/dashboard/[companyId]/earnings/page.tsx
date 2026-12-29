import { getCompanyProgram, requireDashboardAdmin } from "@/lib/dashboard";
import { summarizeEarnings } from "@/lib/earnings";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function EarningsPage({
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
		include: { earningsEvents: true },
	});

	const rows = affiliates
		.map((affiliate) => ({
			affiliate,
			totals: summarizeEarnings(affiliate.earningsEvents),
		}))
		.sort((a, b) => b.totals.totalEarned - a.totals.totalEarned);

	return (
		<div className="p-8">
			<div className="max-w-7xl mx-auto">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
					Earnings
				</h1>
				<div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
					<table className="min-w-full text-left">
						<thead className="bg-gray-50 dark:bg-gray-700">
							<tr>
								<th className="px-4 py-3 text-sm font-semibold">User ID</th>
								<th className="px-4 py-3 text-sm font-semibold">Clicks</th>
								<th className="px-4 py-3 text-sm font-semibold">Conversions</th>
								<th className="px-4 py-3 text-sm font-semibold">Pending</th>
								<th className="px-4 py-3 text-sm font-semibold">Paid</th>
							</tr>
						</thead>
						<tbody>
							{rows.map(({ affiliate, totals }) => (
								<tr
									key={affiliate.id}
									className="border-t border-gray-200 dark:border-gray-700"
								>
									<td className="px-4 py-3 font-mono text-sm">
										{affiliate.userId}
									</td>
									<td className="px-4 py-3">{totals.clicks}</td>
									<td className="px-4 py-3">{totals.conversionsCount}</td>
									<td className="px-4 py-3">
										${totals.pendingAmount.toFixed(2)}
									</td>
									<td className="px-4 py-3">${totals.paidAmount.toFixed(2)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>
		</div>
	);
}
