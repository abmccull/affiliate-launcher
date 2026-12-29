import { summarizeEarnings } from "@/lib/earnings";
import { prisma } from "@/lib/prisma";
import { whopSdk } from "@/lib/whop-sdk";
import { headers } from "next/headers";

export default async function ExperienceEarningsPage({
	params,
}: {
	params: Promise<{ experienceId: string }>;
}) {
	const headersList = await headers();
	const { experienceId } = await params;
	const { userId } = await whopSdk.verifyUserToken(headersList);
	const accessResult = await whopSdk.access.checkIfUserHasAccessToExperience({
		userId,
		experienceId,
	});

	if (!accessResult.hasAccess) {
		return <div className="p-8">Access denied</div>;
	}

	const experience = await whopSdk.experiences.getExperience({ experienceId });
	const program = await prisma.program.findUnique({
		where: { companyId: experience.company.id },
	});

	if (!program) {
		return <div className="p-8">No affiliate program available</div>;
	}

	const affiliate = await prisma.affiliate.findUnique({
		where: {
			programId_userId: { programId: program.id, userId },
		},
		include: {
			earningsEvents: { orderBy: { createdAt: "desc" }, take: 50 },
		},
	});

	if (!affiliate || affiliate.status !== "approved") {
		return (
			<div className="p-8">
				You must be an approved affiliate to view earnings.
			</div>
		);
	}

	const totals = summarizeEarnings(affiliate.earningsEvents);

	return (
		<div className="p-8">
			<div className="max-w-5xl mx-auto space-y-6">
				<h1 className="text-3xl font-bold">Your earnings</h1>
				<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
					<div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
						<p className="text-sm text-gray-500">Pending</p>
						<p className="text-2xl font-bold">
							${totals.pendingAmount.toFixed(2)}
						</p>
					</div>
					<div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
						<p className="text-sm text-gray-500">Paid</p>
						<p className="text-2xl font-bold">
							${totals.paidAmount.toFixed(2)}
						</p>
					</div>
					<div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
						<p className="text-sm text-gray-500">Conversions</p>
						<p className="text-2xl font-bold">{totals.conversionsCount}</p>
					</div>
				</div>
				<ul className="bg-white dark:bg-gray-800 rounded-lg shadow divide-y">
					{affiliate.earningsEvents.map((event) => (
						<li key={event.id} className="p-4 flex justify-between text-sm">
							<span className="capitalize">{event.type}</span>
							<span>${event.amount.toFixed(2)}</span>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}
