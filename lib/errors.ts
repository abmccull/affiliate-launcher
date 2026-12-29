export class HttpError extends Error {
	readonly status: number;

	constructor(status: number, message: string) {
		super(message);
		this.name = "HttpError";
		this.status = status;
	}
}

export function unauthorized(message = "Unauthorized"): HttpError {
	return new HttpError(401, message);
}

export function forbidden(message = "Forbidden"): HttpError {
	return new HttpError(403, message);
}

export function notFound(message = "Not found"): HttpError {
	return new HttpError(404, message);
}

export function badRequest(message: string): HttpError {
	return new HttpError(400, message);
}

export interface ErrorResponseBody {
	status: number;
	message: string;
}

/**
 * Map thrown errors to a safe HTTP status and client-facing message.
 * Internal details are never returned for unexpected failures.
 */
export function toErrorResponse(error: unknown): ErrorResponseBody {
	if (error instanceof HttpError) {
		return { status: error.status, message: error.message };
	}

	const message = error instanceof Error ? error.message : "";

	if (message.startsWith("Unauthorized")) {
		return { status: 401, message: "Unauthorized" };
	}
	if (message.startsWith("Forbidden")) {
		return { status: 403, message: "Forbidden" };
	}
	if (message.startsWith("NotFound") || message.startsWith("Not found")) {
		return { status: 404, message: "Not found" };
	}

	return { status: 500, message: "Internal server error" };
}
