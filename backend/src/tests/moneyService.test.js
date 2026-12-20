import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateParticipantShares,
  distributeByIntegerWeights,
} from '../services/moneyService.js';

describe('moneyService — integer paise split calculations', () => {
  it('splits equally with deterministic remainder distribution (₹100 / 3)', () => {
    const shares = calculateParticipantShares({
      amountPaise: 10000,
      splitType: 'equal',
      participants: [{ user: 'u1' }, { user: 'u2' }, { user: 'u3' }],
    });
    assert.deepEqual(
      shares.map((s) => s.sharePaise),
      [3334, 3333, 3333]
    );
    assert.equal(
      shares.reduce((sum, s) => sum + s.sharePaise, 0),
      10000
    );
  });

  it('accepts valid exact splits summing to amountPaise', () => {
    const shares = calculateParticipantShares({
      amountPaise: 50000,
      splitType: 'exact',
      participants: [
        { user: 'u1', sharePaise: 20000 },
        { user: 'u2', sharePaise: 17550 },
        { user: 'u3', sharePaise: 12450 },
      ],
    });
    assert.equal(shares.reduce((sum, s) => sum + s.sharePaise, 0), 50000);
  });

  it('rejects exact splits that do not sum to amountPaise', () => {
    assert.throws(() =>
      calculateParticipantShares({
        amountPaise: 50000,
        splitType: 'exact',
        participants: [
          { user: 'u1', sharePaise: 20000 },
          { user: 'u2', sharePaise: 29999 },
        ],
      })
    );
  });

  it('splits percentages using largest remainder so total equals amountPaise exactly', () => {
    const shares = calculateParticipantShares({
      amountPaise: 10001,
      splitType: 'percentage',
      participants: [
        { user: 'u1', percentageBps: 3334 },
        { user: 'u2', percentageBps: 3333 },
        { user: 'u3', percentageBps: 3333 },
      ],
    });
    assert.equal(shares.reduce((sum, s) => sum + s.sharePaise, 0), 10001);
    assert.ok(shares.every((s) => Number.isInteger(s.sharePaise)));
  });

  it('rejects percentage splits not summing to 10000 bps (100%)', () => {
    assert.throws(() =>
      calculateParticipantShares({
        amountPaise: 10000,
        splitType: 'percentage',
        participants: [
          { user: 'u1', percentageBps: 5000 },
          { user: 'u2', percentageBps: 4900 },
        ],
      })
    );
  });

  it('splits unequal weighted shares proportionally (2:1:1)', () => {
    const shares = calculateParticipantShares({
      amountPaise: 10000,
      splitType: 'unequal',
      participants: [
        { user: 'u1', weight: 2 },
        { user: 'u2', weight: 1 },
        { user: 'u3', weight: 1 },
      ],
    });
    assert.deepEqual(
      shares.map((s) => s.sharePaise),
      [5000, 2500, 2500]
    );
  });

  it('handles non-divisible unequal weighted shares cleanly (1:1:1 on ₹1.01)', () => {
    const shares = distributeByIntegerWeights(101, [1, 1, 1]);
    assert.equal(shares.reduce((a, b) => a + b, 0), 101);
    assert.deepEqual(shares, [34, 34, 33]);
  });

  it('rejects duplicate participants', () => {
    assert.throws(() =>
      calculateParticipantShares({
        amountPaise: 1000,
        splitType: 'equal',
        participants: [{ user: 'u1' }, { user: 'u1' }],
      })
    );
  });

  it('rejects non-integer paise', () => {
    assert.throws(() =>
      calculateParticipantShares({
        amountPaise: 100.5,
        splitType: 'equal',
        participants: [{ user: 'u1' }],
      })
    );
  });
});
