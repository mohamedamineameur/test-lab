import http from 'node:http';
import { assertEqual, describe, it, Kind } from '../src/index.js';

describe('HTTP greeting', { kinds: [Kind.BACKEND, Kind.INTEGRATION] }, () => {
    it('returns payload from a real socket', { kinds: [Kind.INTEGRATION] }, async () => {
        const server = http.createServer((_, res) => {
            res.writeHead(200, { 'Content-Type': 'text/plain' });
            res.end('hello');
        });

        await new Promise((resolve, reject) => {
            server.listen(0, '127.0.0.1', () => resolve(null));
            server.on('error', reject);
        });

        const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
        const text = await fetch(`http://127.0.0.1:${port}/`).then((r) => r.text());
        await new Promise((resolve) => server.close(() => resolve(null)));

        assertEqual(text, 'hello');
    });
});
