import { prisma } from "@/lib/prisma";
import { whopSdk } from "@/lib/whop-sdk";
import { headers } from "next/headers";
import Link from "next/link";

export default async function ExperienceOfferDetailPage({
	params,
}: {
	params: Promise<{ experienceId: string; offerId: string }>;
}) {
	const headersList = await headers();
	const { experienceId, offerId } = await params;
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

	const offer = await prisma.offer.findUnique({
		where: { id: offerId },
		include: { creatives: true },
	});

	if (
		!offer ||
		offer.programId !== program.id ||
		!offer.isPublished ||
		offer.visibility !== "public"
	) {
		return <div className="p-8">Offer not found</div>;
	}

	return (
		<div className="p-8">
			<div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow p-8">
				<Link
					href={`/experiences/${experienceId}/offers`}
					className="text-blue-600 underline"
				>
					Back to offers
				</Link>
				<h1 className="text-3xl font-bold mt-4 mb-4">{offer.name}</h1>
				<p className="text-gray-700 dark:text-gray-300 mb-4">
					{offer.description}
				</p>
				{offer.terms && (
					<p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
						{offer.terms}
					</p>
				)}
				<p className="font-semibold">
					Commission: {offer.rateOverride ?? program.defaultRate}%
				</p>
			</div>
		</div>
	);
}
