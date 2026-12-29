import { getCompanyProgram, requireDashboardAdmin } from "@/lib/dashboard";
import { calculatePendingAmount } from "@/lib/earnings";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { PayoutForm } from "./payout-form";

export default async function PayoutsPage({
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
		where: { programId: program.id, status: "approved" },
		include: { earningsEvents: true },
	});

	const payable = affiliates
		.map((affiliate) => ({
			id: affiliate.id,
			userId: affiliate.userId,
			pendingAmount: calculatePendingAmount(affiliate.earningsEvents),
		}))
		.filter((affiliate) => affiliate.pendingAmount > 0);

	const batches = await prisma.payoutBatch.findMany({
		where: { programId: program.id },
		orderBy: { runAt: "desc" },
		take: 20,
	});

	return (
		<div className="p-8">
			<div className="max-w-7xl mx-auto space-y-8">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white">
					Payouts
				</h1>

				<section className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
					<h2 className="text-xl font-semibold mb-4">Process payouts</h2>
					<PayoutForm
						companyId={companyId}
						programId={program.id}
						affiliates={payable}
					/>
				</section>

				<section className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
					<h2 className="text-xl font-semibold mb-4">Recent batches</h2>
					{batches.length === 0 ? (
						<p className="text-gray-600 dark:text-gray-400">No payouts yet.</p>
					) : (
						<ul className="space-y-2">
							{batches.map((batch) => (
								<li key={batch.id} className="flex justify-between text-sm">
									<span>
										{batch.runAt.toLocaleString()} · {batch.status}
									</span>
									<span>
										{batch.count} affiliate(s) · ${batch.total.toFixed(2)}
									</span>
								</li>
							))}
						</ul>
					)}
				</section>
			</div>
		</div>
	);
}
