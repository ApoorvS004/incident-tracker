import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';
import { validateTransition } from '../src/services/incidents.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('POST /api/incidents rejects invalid input with 400', async () => {
  const response = await fetch(`${baseUrl}/api/incidents`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: '', severity: 'SEV0' }),
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /title/);
});

test('GET /api/incidents rejects invalid pagination with 400', async () => {
  const response = await fetch(`${baseUrl}/api/incidents?page=0`);
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /page/);
});

test('unknown API route returns 404', async () => {
  const response = await fetch(`${baseUrl}/api/not-a-route`);
  assert.equal(response.status, 404);
});

test('status transitions follow the incident rules', () => {
  assert.doesNotThrow(() => validateTransition('open', 'investigating'));
  assert.doesNotThrow(() => validateTransition('investigating', 'resolved'));
  assert.doesNotThrow(() => validateTransition('resolved', 'closed'));
  assert.throws(() => validateTransition('open', 'resolved'), { status: 409 });
  assert.throws(() => validateTransition('closed', 'investigating'), { status: 409 });
  assert.throws(() => validateTransition('resolved', 'investigating'), { status: 400 });
  assert.doesNotThrow(() => validateTransition('resolved', 'investigating', 'Fix deployed'));
});
