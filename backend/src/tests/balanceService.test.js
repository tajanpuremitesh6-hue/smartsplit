import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNetBalances,
  simplifyDebtsFromNetMap,
} from '../services/balanceService.js';

describe('balanceService — net balance & minimum-transaction debt simplification', () => {
  it('maintains strict zero-sum invariant across expenses and settlements', () => {
    const expenses = [
      {
        payer: 'a',
        amountPaise: 9000,
        participants: [
          { user: 'a', sharePaise: 3000 },
          { user: 'b', sharePaise: 3000 },
          { user: 'c', sharePaise: 3000 },
        ],
      },
      {
        payer: 'b',
        amountPaise: 6000,
        participants: [
          { user: 'a', sharePaise: 2000 },
          { user: 'b', sharePaise: 2000 },
          { user: 'c', sharePaise: 2000 },
        ],
      },
    ];
    const settlements = [{ fromUser: 'c', toUser: 'a', amountPaise: 1000 }];

    const net = computeNetBalances({ memberIds: ['a', 'b', 'c'], expenses, settlements });
    const total = Array.from(net.values()).reduce((sum, v) => sum + v, 0);
    assert.equal(total, 0);
    // a: +9000 - 3000 - 2000 - 1000 = +3000
    // b: +6000 - 3000 - 2000 = +1000
    // c: -3000 - 2000 + 1000 = -4000
    assert.equal(net.get('a'), 3000);
    assert.equal(net.get('b'), 1000);
    assert.equal(net.get('c'), -4000);
  });

  it('simplifies cyclic debts into minimal transfers that clear every balance to 0', () => {
    // Net: A +5000, B +2000, C -3000, D -4000
    const net = new Map([
      ['a', 5000],
      ['b', 2000],
      ['c', -3000],
      ['d', -4000],
    ]);

    const transfers = simplifyDebtsFromNetMap(net);
    assert.ok(transfers.length <= 3, 'Must use at most N-1 transactions');

    // Apply transfers and assert all balances hit exact 0
    const applied = new Map(net);
    for (const tx of transfers) {
      applied.set(tx.from, applied.get(tx.from) + tx.amountPaise);
      applied.set(tx.to, applied.get(tx.to) - tx.amountPaise);
    }
    for (const [uid, bal] of applied.entries()) {
      assert.equal(bal, 0, `Balance for ${uid} should be 0 after settlement`);
    }
  });

  it('returns empty transfers when everyone is already settled', () => {
    const net = new Map([
      ['a', 0],
      ['b', 0],
      ['c', 0],
    ]);
    assert.deepEqual(simplifyDebtsFromNetMap(net), []);
  });
});
