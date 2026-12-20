import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration-test-jwt-secret-key-32-chars-min';
process.env.GEMINI_API_KEY = '';

const { MongoMemoryServer } = await import('mongodb-memory-server');
const { connectDB, disconnectDB } = await import('../config/db.js');
const { createApp } = await import('../app.js');

let mongoServer;
let server;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('SmartSplit API integration (MongoDB in-memory)', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api/v1`;
  });

  after(async () => {
    await new Promise((resolve) => server?.close(resolve));
    await disconnectDB();
    await mongoServer?.stop();
  });

  it('runs complete user journey: auth, authorization, 4 split modes, balances, settlement, AI guard', async () => {
    // 1. Health check
    const health = await api('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.dbState, 'connected');

    // 2. Protected route blocks unauthenticated requests
    const unauth = await api('/groups');
    assert.equal(unauth.status, 401);

    // 3. Register 3 users: Aarav, Priya, Stranger (outsider)
    const regA = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Aarav Test', email: 'aarav@test.dev', password: 'Password123!' },
    });
    assert.equal(regA.status, 201);
    const tokenA = regA.data.token;
    const idA = regA.data.user._id;

    const regB = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Priya Test', email: 'priya@test.dev', password: 'Password123!' },
    });
    assert.equal(regB.status, 201);
    const tokenB = regB.data.token;
    const idB = regB.data.user._id;

    const regC = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Outsider Test', email: 'outsider@test.dev', password: 'Password123!' },
    });
    assert.equal(regC.status, 201);
    const tokenC = regC.data.token;

    // 4. Create private group as A
    const createGroupRes = await api('/groups', {
      method: 'POST',
      token: tokenA,
      body: { name: 'Flat 4B', description: 'Shared expenses', category: 'home' },
    });
    assert.equal(createGroupRes.status, 201);
    const groupId = createGroupRes.data.group._id;

    // 5. Security check: Outsider C cannot access A's private group
    const forbiddenGroup = await api(`/groups/${groupId}`, { token: tokenC });
    assert.equal(forbiddenGroup.status, 403);

    // 6. Add Priya to group
    const addMember = await api(`/groups/${groupId}/members`, {
      method: 'POST',
      token: tokenA,
      body: { email: 'priya@test.dev' },
    });
    assert.equal(addMember.status, 201);
    assert.equal(addMember.data.group.members.length, 2);

    // 7. Add EQUAL expense: ₹100.01 paid by A split between A & B -> A +5000, B -5000 (shares 5001, 5000)
    const exp1 = await api('/expenses', {
      method: 'POST',
      token: tokenA,
      body: {
        group: groupId,
        title: 'Coffee',
        amountPaise: 10001,
        category: 'food',
        payer: idA,
        splitType: 'equal',
        participants: [{ user: idA }, { user: idB }],
      },
    });
    assert.equal(exp1.status, 201);
    assert.equal(
      exp1.data.expense.participants.reduce((s, p) => s + p.sharePaise, 0),
      10001
    );

    // 8. Add EXACT expense: ₹500 paid by B (A owes 300, B owes 200)
    const exp2 = await api('/expenses', {
      method: 'POST',
      token: tokenB,
      body: {
        group: groupId,
        title: 'Groceries',
        amountPaise: 50000,
        category: 'groceries',
        payer: idB,
        splitType: 'exact',
        participants: [
          { user: idA, sharePaise: 30000 },
          { user: idB, sharePaise: 20000 },
        ],
      },
    });
    assert.equal(exp2.status, 201);

    // 9. Add PERCENTAGE expense: ₹1000 paid by A (70% / 30%)
    const exp3 = await api('/expenses', {
      method: 'POST',
      token: tokenA,
      body: {
        group: groupId,
        title: 'Wi-Fi Bill',
        amountPaise: 100000,
        category: 'utilities',
        payer: idA,
        splitType: 'percentage',
        participants: [
          { user: idA, percentageBps: 7000 },
          { user: idB, percentageBps: 3000 },
        ],
      },
    });
    assert.equal(exp3.status, 201);

    // 10. Add UNEQUAL weighted expense: ₹900 paid by A (2:1 shares -> A 600, B 300)
    const exp4 = await api('/expenses', {
      method: 'POST',
      token: tokenA,
      body: {
        group: groupId,
        title: 'Water Can',
        amountPaise: 90000,
        category: 'utilities',
        payer: idA,
        splitType: 'unequal',
        participants: [
          { user: idA, weight: 2 },
          { user: idB, weight: 1 },
        ],
      },
    });
    assert.equal(exp4.status, 201);

    // Outsider C cannot create expense in A's group
    const forbiddenExp = await api('/expenses', {
      method: 'POST',
      token: tokenC,
      body: {
        group: groupId,
        title: 'Intruder',
        amountPaise: 500,
        payer: idA,
        splitType: 'equal',
        participants: [{ user: idA }],
      },
    });
    assert.equal(forbiddenExp.status, 403);

    // 11. Verify group net balance:
    // B owes A:
    // exp1: +5000 (B share = 5000)
    // exp2: -30000 (A owes B 30000)
    // exp3: +30000 (B owes A 30000)
    // exp4: +30000 (B owes A 30000)
    // Total A net = +35000, B net = -35000
    const details = await api(`/groups/${groupId}`, { token: tokenA });
    assert.equal(details.status, 200);
    const balA = details.data.balances.find((b) => String(b.user._id) === String(idA)).netPaise;
    const balB = details.data.balances.find((b) => String(b.user._id) === String(idB)).netPaise;
    assert.equal(balA, 35000);
    assert.equal(balB, -35000);
    assert.equal(details.data.simplifiedDebts.length, 1);
    assert.equal(details.data.simplifiedDebts[0].amountPaise, 35000);

    // 12. Cannot remove Priya while balance != 0
    const blockedRemove = await api(`/groups/${groupId}/members/${idB}`, {
      method: 'DELETE',
      token: tokenA,
    });
    assert.equal(blockedRemove.status, 400);

    // 13. Record settlement clearing ₹350.00
    const settleRes = await api('/settlements', {
      method: 'POST',
      token: tokenB,
      body: {
        group: groupId,
        fromUser: idB,
        toUser: idA,
        amountPaise: 35000,
        method: 'upi',
        note: 'Settled via test',
      },
    });
    assert.equal(settleRes.status, 201);

    const afterSettle = await api(`/groups/${groupId}`, { token: tokenA });
    assert.equal(afterSettle.data.simplifiedDebts.length, 0);

    // 14. Dashboard, analytics, notifications
    const dash = await api('/dashboard', { token: tokenA });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.totals.netBalancePaise, 0);

    const analytics = await api('/analytics?range=6m', { token: tokenA });
    assert.equal(analytics.status, 200);
    assert.equal(analytics.data.summary.expenseCount, 4);

    const notifsB = await api('/notifications', { token: tokenB });
    assert.equal(notifsB.status, 200);
    assert.ok(notifsB.data.notifications.length >= 1);

    // 15. AI parse returns clean 503 when GEMINI_API_KEY is not configured
    const aiRes = await api('/ai/parse-expense', {
      method: 'POST',
      token: tokenA,
      body: { text: 'Paid 500 for snacks', groupId },
    });
    assert.equal(aiRes.status, 503);
    assert.equal(aiRes.data.code, 'AI_NOT_CONFIGURED');

    // 16. Now Priya has 0 balance and can be removed cleanly
    const removeOk = await api(`/groups/${groupId}/members/${idB}`, {
      method: 'DELETE',
      token: tokenA,
    });
    assert.equal(removeOk.status, 200);
    assert.equal(removeOk.data.group.members.length, 1);
  });
});
