import { notFound } from "./errors";
import { prisma } from "./prisma";

export async function requireProgramForCompany(
	programId: string,
	companyId: string,
) {
	const program = await prisma.program.findUnique({
		where: { id: programId },
	});

	if (!program || program.companyId !== companyId) {
		throw notFound("Program not found");
	}

	return program;
}

export async function requireOfferForCompany(
	offerId: string,
	companyId: string,
) {
	const offer = await prisma.offer.findUnique({
		where: { id: offerId },
		include: { program: true },
	});

	if (!offer || offer.program.companyId !== companyId) {
		throw notFound("Offer not found");
	}

	return offer;
}
