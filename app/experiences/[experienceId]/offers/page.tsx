import { prisma } from "@/lib/prisma";
import { whopSdk } from "@/lib/whop-sdk";
import { headers } from "next/headers";
import Link from "next/link";

export default async function ExperienceOffersPage({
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
	});

	if (!affiliate || affiliate.status !== "approved") {
		return (
			<div className="p-8">
				You must be an approved affiliate to view offers.
			</div>
		);
	}

	const offers = await prisma.offer.findMany({
		where: {
			programId: program.id,
			isPublished: true,
			visibility: "public",
		},
		orderBy: { createdAt: "desc" },
	});

	return (
		<div className="p-8">
			<div className="max-w-5xl mx-auto">
				<h1 className="text-3xl font-bold mb-6">Offers</h1>
				<div className="space-y-4">
					{offers.map((offer) => (
						<Link
							key={offer.id}
							href={`/experiences/${experienceId}/offers/${offer.id}`}
							className="block bg-white dark:bg-gray-800 rounded-lg shadow p-6"
						>
							<h2 className="text-xl font-bold">{offer.name}</h2>
							<p className="text-gray-600 dark:text-gray-400">
								{offer.description}
							</p>
						</Link>
					))}
				</div>
			</div>
		</div>
	);
}
