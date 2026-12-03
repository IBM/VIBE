import { once } from 'node:events';
import { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

jest.mock('../config', () => ({
	SERVER_CONFIG: { port: 0, host: '127.0.0.1' },
	CORS_CONFIG: { origin: ['http://localhost:3010'] },
	POLLER_CONFIG: { baseIntervalMs: 5000 }
}));
jest.mock('../services/job-poller', () => ({
	jobPoller: { healthCheck: async () => true, startPolling: jest.fn() }
}));
jest.mock('../services/api-service', () => ({ apiService: { executeTest: jest.fn() } }));

import { apiService } from '../services/api-service';

describe('agent service browser origin policy', () => {
	let server: Server;
	let url: string;

	beforeAll(async () => {
		const listen = jest.spyOn(Server.prototype, 'listen');
		try {
			require('../index');
			server = listen.mock.results[0].value;
			if (!server.listening) await once(server, 'listening');
			url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
		} finally {
			listen.mockRestore();
		}
	});

	afterAll(async () => {
		await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
	});

	it('rejects an unlisted origin before form dispatch or preflight approval', async () => {
		const headers = { Origin: 'https://other.example' };
		const form = new URLSearchParams({ test_id: 'fixture', test_input: 'fixture', api_endpoint: 'fixture' });
		const post = await fetch(url + '/execute-test', { method: 'POST', headers, body: form });
		expect(post.status).toBe(403);
		expect(post.headers.get('access-control-allow-origin')).toBeNull();
		expect(apiService.executeTest).not.toHaveBeenCalled();

		const preflight = await fetch(url + '/execute-test', {
			method: 'OPTIONS',
			headers: { ...headers, 'Access-Control-Request-Method': 'POST' }
		});
		expect(preflight.status).toBe(403);
	});

	it('serves allowed browser requests and headerless clients', async () => {
		const origin = 'http://localhost:3010';
		const response = await fetch(url + '/health', { headers: { Origin: origin } });
		expect(response.status).toBe(200);
		expect(response.headers.get('access-control-allow-origin')).toBe(origin);
		expect((await fetch(url + '/health')).status).toBe(200);
		const preflight = await fetch(url + '/execute-test', {
			method: 'OPTIONS',
			headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' }
		});
		expect(preflight.status).toBe(204);
		expect(preflight.headers.get('access-control-allow-origin')).toBe(origin);
	});
});
