const assert = require('node:assert/strict');
const { test } = require('node:test');
const { request } = require('./api-test-setup.cjs');

test('TC-002 – Dostop do profila brez prijave', async () => {
    const response = await request('/user/profile');

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'No token provided.' });
});
