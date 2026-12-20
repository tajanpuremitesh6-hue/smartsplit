import { ApiError } from '../utils/ApiError.js';

/**
 * Format integer paise as INR string for server-generated summaries/notifications.
 */
export function formatPaiseINR(paise) {
  const safe = Math.round(Number(paise) || 0);
  const abs = Math.abs(safe);
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: abs % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs / 100);
  return safe < 0 ? `-${formatted}` : formatted;
}

/**
 * Distribute `totalPaise` proportionally by non-negative integer weights using the
 * largest-remainder (Hamilton) method so the sum strictly equals `totalPaise`.
 */
export function distributeByIntegerWeights(totalPaise, weights) {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) {
    throw new ApiError(400, 'amountPaise must be a positive integer', { code: 'INVALID_AMOUNT' });
  }
  const bigWeights = weights.map((w) => BigInt(w));
  const weightSum = bigWeights.reduce((acc, w) => acc + w, 0n);
  if (weightSum <= 0n) {
    throw new ApiError(400, 'Total split weight must be greater than zero', { code: 'INVALID_SPLIT' });
  }

  const totalBig = BigInt(totalPaise);
  const rows = bigWeights.map((w, idx) => {
    const numerator = totalBig * w;
    return {
      idx,
      sharePaise: Number(numerator / weightSum),
      remainder: numerator % weightSum,
    };
  });

  const allocated = rows.reduce((acc, r) => acc + r.sharePaise, 0);
  const leftOver = totalPaise - allocated;

  const sorted = [...rows].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder > a.remainder ? 1 : -1;
    return a.idx - b.idx;
  });

  for (let i = 0; i < leftOver; i++) {
    sorted[i].sharePaise += 1;
  }

  return rows.map((r) => r.sharePaise);
}

/**
 * Compute authoritative integer-paise participant shares for all 4 split modes.
 * Enforces no duplicates, positive total, integer shares, and exact sum conservation.
 */
export function calculateParticipantShares({ amountPaise, splitType, participants }) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new ApiError(400, 'amountPaise must be a positive integer.', { code: 'INVALID_AMOUNT' });
  }
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new ApiError(400, 'Select at least one participant.', { code: 'INVALID_PARTICIPANTS' });
  }

  const seen = new Set();
  for (const p of participants) {
    const uid = String(p.user);
    if (seen.has(uid)) {
      throw new ApiError(400, 'Duplicate participants are not allowed.', { code: 'DUPLICATE_PARTICIPANT' });
    }
    seen.add(uid);
  }

  const n = participants.length;

  if (splitType === 'equal') {
    const base = Math.floor(amountPaise / n);
    const rem = amountPaise % n;
    return participants.map((p, idx) => ({
      user: p.user,
      sharePaise: base + (idx < rem ? 1 : 0),
      percentageBps: null,
      weight: null,
    }));
  }

  if (splitType === 'exact') {
    const resolved = participants.map((p) => {
      if (!Number.isInteger(p.sharePaise) || p.sharePaise < 0) {
        throw new ApiError(400, 'Each exact share must be a non-negative integer in paise.', {
          code: 'INVALID_EXACT_SHARE',
        });
      }
      return {
        user: p.user,
        sharePaise: p.sharePaise,
        percentageBps: null,
        weight: null,
      };
    });
    const sum = resolved.reduce((acc, r) => acc + r.sharePaise, 0);
    if (sum !== amountPaise) {
      throw new ApiError(
        400,
        `Exact shares (${formatPaiseINR(sum)}) must equal the total amount (${formatPaiseINR(amountPaise)}).`,
        { code: 'SPLIT_SUM_MISMATCH' }
      );
    }
    return resolved;
  }

  if (splitType === 'percentage') {
    const bpsList = participants.map((p) => {
      if (!Number.isInteger(p.percentageBps) || p.percentageBps < 0 || p.percentageBps > 10000) {
        throw new ApiError(400, 'Each percentage must be between 0% and 100%.', {
          code: 'INVALID_PERCENTAGE',
        });
      }
      return p.percentageBps;
    });
    const totalBps = bpsList.reduce((acc, b) => acc + b, 0);
    if (totalBps !== 10000) {
      throw new ApiError(
        400,
        `Percentages must add up to exactly 100% (currently ${(totalBps / 100).toFixed(2)}%).`,
        { code: 'PERCENTAGE_SUM_MISMATCH' }
      );
    }
    const shares = distributeByIntegerWeights(amountPaise, bpsList);
    return participants.map((p, idx) => ({
      user: p.user,
      sharePaise: shares[idx],
      percentageBps: bpsList[idx],
      weight: null,
    }));
  }

  if (splitType === 'unequal') {
    const weights = participants.map((p) => {
      const w = Number(p.weight);
      if (!Number.isFinite(w) || w < 0) {
        throw new ApiError(400, 'Each share weight must be a non-negative number.', {
          code: 'INVALID_WEIGHT',
        });
      }
      return w;
    });
    const scaled = weights.map((w) => Math.round(w * 10000));
    const shares = distributeByIntegerWeights(amountPaise, scaled);
    return participants.map((p, idx) => ({
      user: p.user,
      sharePaise: shares[idx],
      percentageBps: null,
      weight: weights[idx],
    }));
  }

  throw new ApiError(400, `Unsupported split type: ${splitType}`, { code: 'INVALID_SPLIT_TYPE' });
}
