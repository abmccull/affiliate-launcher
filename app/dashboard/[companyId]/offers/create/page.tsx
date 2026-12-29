import { getCompanyProgram, requireDashboardAdmin } from "@/lib/dashboard";
import Link from "next/link";
import { OfferForm } from "../offer-form";

export default async function CreateOfferPage({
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

	return (
		<div className="p-8">
			<div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow p-8">
				<h1 className="text-3xl font-bold mb-6">Create offer</h1>
				<OfferForm companyId={companyId} programId={program.id} />
			</div>
		</div>
	);
}
