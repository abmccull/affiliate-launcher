import { NextResponse } from "next/server";
import { toErrorResponse } from "./errors";

export {
	badRequest,
	forbidden,
	HttpError,
	notFound,
	unauthorized,
} from "./errors";

export function jsonError(error: unknown): NextResponse {
	const mapped = toErrorResponse(error);
	if (mapped.status >= 500) {
		console.error(error);
	}
	return NextResponse.json(
		{ error: mapped.message },
		{ status: mapped.status },
	);
}
