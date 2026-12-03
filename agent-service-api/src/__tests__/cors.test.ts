import { getCorsOptions } from '../config/cors';

describe('agent-service-api getCorsOptions', () => {
	it('returns wildcard options when originConfig is *', () => {
		const options = getCorsOptions('*');
		expect(options).toEqual({ origin: '*' });
	});

	it('allows requests with no origin', (done) => {
		const options = getCorsOptions(['http://localhost:5100']);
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
		const options = getCorsOptions(['http://localhost:3000', 'http://localhost:5100']);
		const originFn = options.origin as (
			origin: string | undefined,
			callback: (err: Error | null, allow?: boolean) => void
		) => void;

		originFn('http://localhost:3000', (err, allow) => {
			expect(err).toBeNull();
			expect(allow).toBe(true);
			done();
		});
	});

	it('disallows unlisted origins by passing false without throwing error', (done) => {
		const options = getCorsOptions(['http://localhost:3000']);
		const originFn = options.origin as (
			origin: string | undefined,
			callback: (err: Error | null, allow?: boolean) => void
		) => void;

		originFn('http://attacker.com', (err, allow) => {
			expect(err).toBeNull();
			expect(allow).toBe(false);
			done();
		});
	});
});
