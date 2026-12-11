const assert = require('node:assert/strict');
const { test } = require('node:test');
const { request } = require('./api-test-setup.cjs');
const User = require('../dist/models/User').default;
const { generateAccessToken } = require('../dist/lib/jwtHelper');

test('TC-006 – Trajanje ročno dodane tekme', async (t) => {
    const user = await User.create({ username: 'match-tester', email: 'match@example.com', password: 'testno-geslo' });
    const token = generateAccessToken({ userId: user.id, username: user.username });
    const match = {
        gameMode: 'CLASSIC',
        winnerTeamId: '100',
        teams: [{ teamId: '100', won: true, players: [] }],
    };

    for (const [id, durationSeconds, status, expectedDuration] of [
        ['TC-006a', -1, 400],
        ['TC-006b', 0, 201, 0],
        ['TC-006c', 1, 201, 1],
        ['TC-006d', 1.5, 201, 1],
        ['TC-006e', 'abc', 400],
        ['TC-006f', undefined, 400],
    ]) {
        await t.test(id, async () => {
            const response = await request('/played-matches/custom', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Cookie: `lolek-token=${token}`,
                },
                body: JSON.stringify({ ...match, durationSeconds }),
            });

            assert.equal(response.status, status);
            const body = await response.json();
            if (status === 201) {
                assert.equal(body.match.durationSeconds, expectedDuration);
            } else {
                assert.deepEqual(body, { error: 'durationSeconds must be a non-negative number.' });
            }
        });
    }
});
