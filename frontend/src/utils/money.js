const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Format integer paise as INR currency string (e.g., 125050 -> "₹1,250.50")
 */
export function formatPaise(paise, { compact = false, showSign = false } = {}) {
  const safe = Number.isFinite(Number(paise)) ? Math.round(Number(paise)) : 0;
  const abs = Math.abs(safe);
  const formatted = compact && abs % 100 === 0
    ? inrCompactFormatter.format(abs / 100)
    : inrFormatter.format(abs / 100);

  if (safe < 0) return `-${formatted}`;
  if (showSign && safe > 0) return `+${formatted}`;
  return formatted;
}

/**
 * Convert integer paise to plain decimal string for form inputs (e.g. 125050 -> "1250.50")
 */
export function paiseToInput(paise) {
  const safe = Number.isFinite(Number(paise)) ? Math.round(Number(paise)) : 0;
  if (safe === 0) return '';
  return (safe / 100).toFixed(safe % 100 === 0 ? 0 : 2);
}

/**
 * Safely parse a user-typed INR string (e.g. "1234.5" or "1,234.50") into integer paise.
 * Returns null if invalid. Avoids float multiplication drift via string splitting.
 */
export function parseRupeesToPaise(input) {
  if (input === null || input === undefined) return null;
  const cleaned = String(input).trim().replace(/[₹,\s]/g, '');
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;

  const [wholePart, fracPart = ''] = cleaned.split('.');
  const rupees = Number(wholePart);
  const paise = Number(fracPart.padEnd(2, '0'));
  const total = rupees * 100 + paise;
  if (!Number.isSafeInteger(total)) return null;
  return total;
}

/**
 * Convert percentage string (e.g., "33.33") into integer basis points (3333).
 */
export function parsePercentToBps(input) {
  const cleaned = String(input ?? '').trim().replace(/[%\s]/g, '');
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const bps = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(bps) || bps < 0 || bps > 10000) return null;
  return bps;
}

/**
 * Compute integer paise shares client-side for live preview (mirrors backend moneyService).
 */
export function computePreviewShares({ amountPaise, splitType, participants }) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0 || !participants?.length) {
    return { shares: [], valid: false, message: 'Enter a valid amount and select participants.' };
  }

  const n = participants.length;

  if (splitType === 'equal') {
    const base = Math.floor(amountPaise / n);
    const rem = amountPaise % n;
    const shares = participants.map((p, idx) => ({
      user: p.user,
      sharePaise: base + (idx < rem ? 1 : 0),
    }));
    return { shares, valid: true, diffPaise: 0 };
  }

  if (splitType === 'exact') {
    const shares = participants.map((p) => ({
      user: p.user,
      sharePaise: Number.isInteger(p.sharePaise) ? p.sharePaise : 0,
    }));
    const sum = shares.reduce((acc, s) => acc + s.sharePaise, 0);
    const diff = amountPaise - sum;
    return {
      shares,
      valid: diff === 0 && shares.every((s) => s.sharePaise >= 0),
      diffPaise: diff,
      message: diff === 0 ? '' : diff > 0
        ? `${formatPaise(diff)} remaining to allocate`
        : `${formatPaise(Math.abs(diff))} over the total amount`,
    };
  }

  if (splitType === 'percentage') {
    const bpsList = participants.map((p) => Number.isInteger(p.percentageBps) ? p.percentageBps : 0);
    const totalBps = bpsList.reduce((acc, b) => acc + b, 0);
    if (totalBps !== 10000) {
      const diffBps = 10000 - totalBps;
      return {
        shares: participants.map((p, i) => ({
          user: p.user,
          sharePaise: Math.floor((amountPaise * bpsList[i]) / 10000),
          percentageBps: bpsList[i],
        })),
        valid: false,
        diffBps,
        message: diffBps > 0
          ? `${(diffBps / 100).toFixed(2)}% remaining to reach 100%`
          : `${(Math.abs(diffBps) / 100).toFixed(2)}% over 100%`,
      };
    }

    const raw = bpsList.map((bps, idx) => {
      const numerator = BigInt(amountPaise) * BigInt(bps);
      const floor = Number(numerator / 10000n);
      const rem = Number(numerator % 10000n);
      return { idx, floor, rem, bps };
    });
    let remaining = amountPaise - raw.reduce((acc, r) => acc + r.floor, 0);
    const ordered = [...raw].sort((a, b) => b.rem - a.rem || a.idx - b.idx);
    for (let i = 0; i < remaining; i++) {
      ordered[i].floor += 1;
    }
    return {
      shares: raw.map((r) => ({
        user: participants[r.idx].user,
        sharePaise: r.floor,
        percentageBps: r.bps,
      })),
      valid: true,
      diffBps: 0,
    };
  }

  if (splitType === 'unequal') {
    const weights = participants.map((p) => {
      const w = Number(p.weight);
      return Number.isFinite(w) && w >= 0 ? w : 0;
    });
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);
    if (totalWeight <= 0) {
      return {
        shares: participants.map((p) => ({ user: p.user, sharePaise: 0, weight: 0 })),
        valid: false,
        message: 'Total share weight must be greater than 0.',
      };
    }

    // Convert weights to integer scale (multiply by 10000 to support up to 4 decimals cleanly)
    const scaled = weights.map((w) => Math.round(w * 10000));
    const scaledSum = BigInt(scaled.reduce((acc, s) => acc + s, 0));
    if (scaledSum === 0n) {
      return { shares: [], valid: false, message: 'Enter positive share weights.' };
    }

    const raw = scaled.map((s, idx) => {
      const numerator = BigInt(amountPaise) * BigInt(s);
      const floor = Number(numerator / scaledSum);
      const rem = Number(numerator % scaledSum);
      return { idx, floor, rem, weight: weights[idx] };
    });
    const remaining = amountPaise - raw.reduce((acc, r) => acc + r.floor, 0);
    const ordered = [...raw].sort((a, b) => b.rem - a.rem || a.idx - b.idx);
    for (let i = 0; i < remaining; i++) {
      ordered[i].floor += 1;
    }

    return {
      shares: raw.map((r) => ({
        user: participants[r.idx].user,
        sharePaise: r.floor,
        weight: r.weight,
      })),
      valid: true,
    };
  }

  return { shares: [], valid: false, message: 'Unsupported split type.' };
}
