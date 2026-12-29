import { getCompanyProgram, requireDashboardAdmin } from "@/lib/dashboard";
import { ProgramSetupForm } from "../program-setup-form";

export default async function SettingsPage({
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

	return (
		<div className="p-8">
			<div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow p-8">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
					Program settings
				</h1>
				<ProgramSetupForm companyId={companyId} existingProgram={program} />
			</div>
		</div>
	);
}
