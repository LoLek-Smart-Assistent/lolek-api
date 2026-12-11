const assert = require('node:assert/strict');
const { test } = require('node:test');
const { request } = require('./api-test-setup.cjs');

test('TC-005 – Prepis govora brez zvočne datoteke', async () => {
    const response = await request('/voice/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'No audio file was uploaded' });
});
