// All money is handled as integer cents. Currency: US dollars.
const MAX_CENTS = 10000000; // $100,000.00 per expense (inclusive upper limit)

// "12.34" or 12.34 -> 1234. Returns null if not a valid positive amount with at most 2 decimals.
function parseDollarsToCents(input) {
  const s = String(input ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ''] = s.split('.');
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > MAX_CENTS) return null;
  return cents;
}

function formatCents(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100).toLocaleString('en-US')}.${String(abs % 100).padStart(2, '0')}`;
}

// Equal split. Rounding rule: base = floor(total / n); the (total % n) leftover cents
// go one each to the first roommates (ordered by id), so shares always add up to the total.
// balance = paid - share  (positive: is owed money, negative: owes money).
function computeSettlement(roommates, expenses) {
  const sorted = [...roommates].sort((a, b) => a.id - b.id);
  const n = sorted.length;
  const total = expenses.reduce((sum, e) => sum + e.amount_cents, 0);
  const base = n ? Math.floor(total / n) : 0;
  const remainder = n ? total % n : 0;

  const balances = sorted.map((r, i) => {
    const paid = expenses.filter((e) => e.roommate_id === r.id).reduce((s, e) => s + e.amount_cents, 0);
    const share = base + (i < remainder ? 1 : 0);
    return { id: r.id, name: r.name, paid_cents: paid, share_cents: share, balance_cents: paid - share };
  });

  // Who pays whom: match largest debtor with largest creditor until everyone is even.
  const creditors = balances.filter((b) => b.balance_cents > 0).map((b) => ({ ...b, left: b.balance_cents }));
  const debtors = balances.filter((b) => b.balance_cents < 0).map((b) => ({ ...b, left: -b.balance_cents }));
  creditors.sort((a, b) => b.left - a.left);
  debtors.sort((a, b) => b.left - a.left);
  const transfers = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].left, creditors[j].left);
    transfers.push({ from: debtors[i].name, to: creditors[j].name, amount_cents: amt });
    debtors[i].left -= amt;
    creditors[j].left -= amt;
    if (debtors[i].left === 0) i++;
    if (creditors[j].left === 0) j++;
  }

  return { total_cents: total, fair_share_cents: base, roommate_count: n, balances, transfers };
}

module.exports = { MAX_CENTS, parseDollarsToCents, formatCents, computeSettlement };
