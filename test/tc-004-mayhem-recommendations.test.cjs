const assert = require('node:assert/strict');
const { test } = require('node:test');
const { request } = require('./api-test-setup.cjs');
const MayhemSuggestedItems = require('../dist/models/MayhemSuggestedItems').default;

test('TC-004 – Priporočila Mayhem glede na število prvakov', async (t) => {
    await MayhemSuggestedItems.insertMany([
        { championName: 'Ahri', championId: '103', version: '16.10.1' },
        { championName: 'Jinx', championId: '222', version: '16.10.1' },
    ]);

    const response = await request('/mayhem-suggested-items?champion=ahri&champion=Jinx');

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.deepEqual(body.requestedChampions, ['ahri', 'Jinx']);
    assert.equal(body.foundCount, 2);
    assert.deepEqual(body.notFoundChampions, []);
    assert.deepEqual(body.results.map(result => result.championName).sort(), ['Ahri', 'Jinx']);
    for (const result of body.results) {
        assert.ok(Array.isArray(result.coreItems));
        assert.equal(typeof result.suggestedItems, 'object');
        assert.ok(result.suggestedItems);
    }

    await t.test('TC-004a – Brez imen', async () => {
        const result = await request('/mayhem-suggested-items');

        assert.equal(result.status, 400);
        assert.deepEqual(await result.json(), {
            error: 'Provide at least one champion name using ?champions=Ahri,Jinx or repeated ?champion=Ahri&champion=Jinx.',
        });
    });

    for (const [id, champions, found, missing] of [
        ['TC-004b', ['Ahri'], ['Ahri'], []],
        ['TC-004c', ['NeznaniPrvak'], [], ['NeznaniPrvak']],
        ['TC-004d', ['Ahri', 'NeznaniPrvak'], ['Ahri'], ['NeznaniPrvak']],
    ]) {
        await t.test(id, async () => {
            const query = new URLSearchParams(champions.map(name => ['champion', name]));
            const result = await request(`/mayhem-suggested-items?${query}`);

            assert.equal(result.status, 200);
            const { requestedChampions, foundCount, notFoundChampions, results } = await result.json();
            assert.deepEqual(requestedChampions, champions);
            assert.equal(foundCount, found.length);
            assert.deepEqual(notFoundChampions, missing);
            assert.deepEqual(results.map(entry => entry.championName), found);
        });
    }
});
