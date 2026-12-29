import { getCompanyProgram, requireDashboardAdmin } from "@/lib/dashboard";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { CreativeUploadForm } from "./upload-form";

export default async function CreativesDashboardPage({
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

	const offers = await prisma.offer.findMany({
		where: { programId: program.id },
		select: { id: true, name: true },
		orderBy: { createdAt: "desc" },
	});

	const creatives = await prisma.creative.findMany({
		where: { offer: { programId: program.id } },
		include: { offer: { select: { name: true } } },
		orderBy: { createdAt: "desc" },
	});

	return (
		<div className="p-8">
			<div className="max-w-7xl mx-auto space-y-8">
				<h1 className="text-3xl font-bold text-gray-900 dark:text-white">
					Creatives
				</h1>
				<section className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
					<h2 className="text-xl font-semibold mb-4">Upload a creative</h2>
					<CreativeUploadForm companyId={companyId} offers={offers} />
				</section>
				<section className="grid grid-cols-1 md:grid-cols-2 gap-4">
					{creatives.map((creative) => (
						<article
							key={creative.id}
							className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
						>
							<h3 className="font-bold">{creative.title}</h3>
							<p className="text-sm text-gray-600 dark:text-gray-400">
								{creative.offer.name} · {creative.type}
							</p>
							<a
								href={creative.url}
								className="text-blue-600 underline text-sm"
								target="_blank"
								rel="noopener noreferrer"
							>
								Open asset
							</a>
						</article>
					))}
				</section>
			</div>
		</div>
	);
}
