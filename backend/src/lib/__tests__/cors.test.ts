import { DisallowedOriginError, getCorsOptions } from '@ibm-vibe/config';

describe('getCorsOptions', () => {
	it('returns wildcard options when originConfig is *', () => {
		const options = getCorsOptions('*');
		expect(options).toEqual({ origin: '*' });
	});

	it('allows requests with no origin (e.g. curl, same-origin, server-to-server)', (done) => {
		const options = getCorsOptions(['http://localhost:3000']);
		expect(typeof options.origin).toBe('function');

		const originFn = options.origin as (
			origin: string | undefined,
			callback: (err: Error | null, allow?: boolean) => void
		) => void;

		originFn(undefined, (err, allow) => {
			expect(err).toBeNull();
			expect(allow).toBe(true);
			done();
		});
	});

	it('allows allowed origins in origin array', (done) => {
		const options = getCorsOptions(['http://localhost:3000', 'http://127.0.0.1:3000']);
		const originFn = options.origin as (
			origin: string | undefined,
			callback: (err: Error | null, allow?: boolean) => void
		) => void;

		originFn('http://localhost:3000', (err, allow) => {
			expect(err).toBeNull();
			expect(allow).toBe(true);

			originFn('http://127.0.0.1:3000', (err2, allow2) => {
				expect(err2).toBeNull();
				expect(allow2).toBe(true);
				done();
			});
		});
	});

	it('disallows origins not in origin array with a policy error', (done) => {
		const options = getCorsOptions(['http://localhost:3000']);
		const originFn = options.origin as (
			origin: string | undefined,
			callback: (err: Error | null, allow?: boolean) => void
		) => void;

		originFn('http://evil.com', (err, allow) => {
			expect(err).toBeInstanceOf(DisallowedOriginError);
			expect(allow).toBeUndefined();
			done();
		});
	});

	it('enables credentials when using an origin list', () => {
		const options = getCorsOptions(['http://localhost:3000']);
		expect(options.credentials).toBe(true);
	});
});
