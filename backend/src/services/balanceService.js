/**
 * Compute exact integer-paise net balance per user for a set of expenses & settlements.
 * Convention:
 *   positive netPaise -> owed money (creditor)
 *   negative netPaise -> owes money (debtor)
 * Sum of all netPaise values across the group is always strictly 0.
 */
export function computeNetBalances({ memberIds = [], expenses = [], settlements = [] }) {
  const net = new Map();

  for (const id of memberIds) {
    net.set(String(id), 0);
  }

  const add = (id, delta) => {
    const key = String(id);
    net.set(key, (net.get(key) || 0) + delta);
  };

  for (const exp of expenses) {
    const payerId = String(exp.payer?._id || exp.payer);
    add(payerId, exp.amountPaise);
    for (const p of exp.participants || []) {
      const uid = String(p.user?._id || p.user);
      add(uid, -p.sharePaise);
    }
  }

  for (const s of settlements) {
    const fromId = String(s.fromUser?._id || s.fromUser);
    const toId = String(s.toUser?._id || s.toUser);
    // fromUser pays toUser -> increases fromUser's net balance, decreases toUser's net balance
    add(fromId, s.amountPaise);
    add(toId, -s.amountPaise);
  }

  return net;
}

/**
 * Greedy minimum-transaction debt simplification algorithm.
 * Guarantees exact paise conservation and at most (N - 1) transfers for N non-zero balances.
 */
export function simplifyDebtsFromNetMap(netMap) {
  const creditors = [];
  const debtors = [];

  for (const [userId, amount] of netMap.entries()) {
    if (amount > 0) creditors.push({ userId, amount });
    else if (amount < 0) debtors.push({ userId, amount: -amount });
  }

  const transfers = [];

  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));
    debtors.sort((a, b) => b.amount - a.amount || a.userId.localeCompare(b.userId));

    const creditor = creditors[0];
    const debtor = debtors[0];
    const settleAmount = Math.min(creditor.amount, debtor.amount);

    if (settleAmount > 0) {
      transfers.push({
        from: debtor.userId,
        to: creditor.userId,
        amountPaise: settleAmount,
      });
    }

    creditor.amount -= settleAmount;
    debtor.amount -= settleAmount;

    if (creditor.amount === 0) creditors.shift();
    if (debtor.amount === 0) debtors.shift();
  }

  return transfers;
}

/**
 * Build enriched balance rows and simplified transfer objects using populated member map.
 */
export function buildGroupBalanceSummary({ group, expenses, settlements }) {
  const userMap = new Map();
  const memberIds = [];

  for (const m of group.members || []) {
    const u = m.user;
    const id = String(u?._id || u);
    memberIds.push(id);
    if (u && typeof u === 'object' && u.name) {
      userMap.set(id, {
        _id: u._id,
        name: u.name,
        email: u.email,
        avatarColor: u.avatarColor,
      });
    } else {
      userMap.set(id, { _id: id, name: 'Member', email: '', avatarColor: '#64748B' });
    }
  }

  const netMap = computeNetBalances({ memberIds, expenses, settlements });

  const balances = Array.from(netMap.entries())
    .map(([userId, netPaise]) => ({
      user: userMap.get(userId) || { _id: userId, name: 'Former Member', email: '', avatarColor: '#94A3B8' },
      netPaise,
    }))
    .sort((a, b) => b.netPaise - a.netPaise);

  const rawTransfers = simplifyDebtsFromNetMap(netMap);
  const simplifiedDebts = rawTransfers.map((t) => ({
    from: userMap.get(t.from) || { _id: t.from, name: 'Former Member', avatarColor: '#94A3B8' },
    to: userMap.get(t.to) || { _id: t.to, name: 'Former Member', avatarColor: '#94A3B8' },
    amountPaise: t.amountPaise,
  }));

  return { balances, simplifiedDebts, netMap };
}
