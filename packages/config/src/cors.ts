export class DisallowedOriginError extends Error {
	constructor() {
		super('Origin is not allowed');
	}
}

export const getCorsOptions = (allowed: string[] | '*') => {
	if (allowed === '*') return { origin: '*' };

	return {
		origin(origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) {
			if (origin === undefined || allowed.includes(origin)) {
				callback(null, true);
			} else {
				callback(new DisallowedOriginError());
			}
		},
		credentials: true
	};
};
