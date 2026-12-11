const assert = require('node:assert/strict');
const { test } = require('node:test');
const { request } = require('./api-test-setup.cjs');
const Item = require('../dist/models/Items').default;

test('TC-003 – Filtriranje predmetov po različici igre', async (t) => {
    await Item.insertMany([
        { itemId: '101', itemName: 'Prvi testni predmet', version: '16.10.1' },
        { itemId: '102', itemName: 'Drugi testni predmet', version: '16.10.1' },
        { itemId: '103', itemName: 'Predmet druge različice', version: '16.11.1' },
    ]);

    const expectedItems = [
        ['101', '16.10.1'],
        ['102', '16.10.1'],
        ['103', '16.11.1'],
    ];

    for (const [name, query, expected] of [
        ['TC-003a – Različica obstaja', '?version=16.10.1', expectedItems.slice(0, 2)],
        ['TC-003b – Različica ne obstaja', '?version=99.99.99', []],
        ['TC-003c – Parameter je izpuščen', '', expectedItems],
    ]) {
        await t.test(name, async () => {
            const response = await request(`/items${query}`);

            assert.equal(response.status, 200);
            const { items } = await response.json();
            assert.deepEqual(items.map(item => [item.itemId, item.version]).sort(), expected);
        });
    }
});
