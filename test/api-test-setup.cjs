const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { after, before } = require('node:test');
const mongoose = require('mongoose');

process.env.ACCESS_TOKEN_SECRET = 'lolek-test-access';
process.env.REFRESH_TOKEN_SECRET = 'lolek-test-refresh';

const app = require('../dist/app').default;

const database = `lolek_test_${randomUUID()}`;
let server;
let baseUrl;

before(async () => {
    await mongoose.connect('mongodb://127.0.0.1:27018', {
        dbName: database,
        serverSelectionTimeoutMS: 5000,
    });
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server?.listening) {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }

    try {
        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.dropDatabase();
        }
    } finally {
        await mongoose.disconnect();
    }
});

function request(path, options) {
    return fetch(`${baseUrl}${path}`, options);
}

module.exports = { request };
