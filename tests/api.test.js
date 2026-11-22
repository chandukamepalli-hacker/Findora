
const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

// Test environment
process.env.JWT_SECRET =
    'test-secret-value-longer-than-thirty-two-chars';

const app = require('../src/app');

// Test 1: GET Items API
test('1 GET items API route is present', async () => {

    const r = await request(app)
        .get('/api/items');

    assert.notEqual(r.status, 404);
});

// Test 2: Registration rejects invalid input
test('2 register rejects invalid input', async () => {

    const r = await request(app)
        .post('/api/auth/register')
        .send({
            name: 'A',
            email: 'bad',
            password: 'short'
        });

    assert.equal(r.status, 400);
});

// Test 3: Login rejects malformed input
test('3 login rejects malformed input', async () => {

    const r = await request(app)
        .post('/api/auth/login')
        .send({
            email: 'bad',
            password: 1
        });

    assert.equal(r.status, 400);
});

// Test 4: Unauthorized item creation
test('4 unauthorized create item', async () => {

    const r = await request(app)
        .post('/api/items')
        .send({});

    assert.equal(r.status, 401);
});

// Test 5: Unauthorized dashboard access
test('5 unauthorized dashboard', async () => {

    const r = await request(app)
        .get('/api/dashboard');

    assert.equal(r.status, 401);
});

// Test 6: Unauthorized claim submission
test('6 unauthorized claims', async () => {

    const r = await request(app)
        .post('/api/claims')
        .send({});

    assert.equal(r.status, 401);
});

// Test 7: Unauthorized admin access
test('7 unauthorized admin stats', async () => {

    const r = await request(app)
        .get('/api/admin/stats');

    assert.equal(r.status, 401);
});

// Test 8: Invalid item ID
test('8 invalid item ID rejected', async () => {

    const r = await request(app)
        .get('/api/items/not-an-id');

    assert.equal(r.status, 400);
});

// Test 9: Unknown API route
test('9 API unknown route returns 404', async () => {

    const r = await request(app)
        .get('/api/no-such-route');

    assert.equal(r.status, 404);
});
