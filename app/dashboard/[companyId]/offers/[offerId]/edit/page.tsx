import { getCompanyProgram, requireDashboardAdmin } from "@/lib/dashboard";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { OfferForm } from "../../offer-form";

export default async function EditOfferPage({
	params,
}: {
	params: Promise<{ companyId: string; offerId: string }>;
}) {
	const { companyId, offerId } = await params;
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

	const offer = await prisma.offer.findUnique({
		where: { id: offerId },
	});

	if (!offer || offer.programId !== program.id) {
		return <div className="p-8">Offer not found</div>;
	}

	return (
		<div className="p-8">
			<div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow p-8">
				<h1 className="text-3xl font-bold mb-6">Edit offer</h1>
				<OfferForm
					companyId={companyId}
					programId={program.id}
					offerId={offer.id}
					initialValues={{
						name: offer.name,
						description: offer.description,
						terms: offer.terms ?? "",
						visibility: offer.visibility,
						rateOverride:
							offer.rateOverride === null ? "" : String(offer.rateOverride),
						isPublished: offer.isPublished,
					}}
				/>
			</div>
		</div>
	);
}
