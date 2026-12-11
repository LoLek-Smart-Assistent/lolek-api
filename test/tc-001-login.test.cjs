const assert = require('node:assert/strict');
const { test } = require('node:test');
const { request } = require('./api-test-setup.cjs');
const User = require('../dist/models/User').default;

const credentials = { email: 'tester@example.com', password: 'a' };

test('TC-001 – Prijava na meji dolžine gesla', async (t) => {
    const user = await User.create({ username: 'tester', ...credentials });
    const response = await request('/authentication/log-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
        user: { id: user.id, username: user.username, email: user.email },
    });
    const cookies = response.headers.getSetCookie();
    assert.equal(cookies.length, 2);
    for (const name of ['lolek-token', 'lolek-refresh-token']) {
        const cookie = cookies.find(value => value.startsWith(`${name}=`));
        assert.ok(cookie, `Manjka piškotek ${name}`);
        assert.match(cookie, /;\s*HttpOnly(?:;|$)/i);
    }

    for (const [id, password, status, error] of [
        ['TC-001a', '', 400, 'Email and password are required.'],
        ['TC-001c', 'b', 401, 'Invalid email or password'],
        ['TC-001b', 'ab', 401, 'Invalid email or password'],
    ]) {
        await t.test(id, async () => {
            const result = await request('/authentication/log-in', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...credentials, password }),
            });

            assert.equal(result.status, status);
            assert.deepEqual(await result.json(), { error });
            assert.deepEqual(result.headers.getSetCookie(), []);
        });
    }
});
