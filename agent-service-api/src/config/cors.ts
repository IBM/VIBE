import { CorsOptions } from 'cors';

/**
 * Returns CorsOptions based on the configured origin setting.
 * When originConfig is '*', wildcard is permitted.
 * When originConfig is an array of origins, only listed origins are allowed,
 * and requests without an Origin header (e.g. same-origin, curl, server-to-server)
 * are permitted. Unmatched origins receive callback(null, false) which omits
 * Access-Control-Allow-Origin without throwing an unhandled 500 error.
 */
export const getCorsOptions = (originConfig: string[] | '*'): CorsOptions => {
	if (originConfig === '*') {
		return { origin: '*' };
	}

	return {
		origin: (origin, callback) => {
			if (!origin || originConfig.includes(origin)) {
				return callback(null, true);
			}
			return callback(null, false);
		},
		credentials: true
	};
};
