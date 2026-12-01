const $ = (id) => document.getElementById(id);
const form = $('expense-form');
const msg = $('message');

function fmt(cents) {
  const abs = Math.abs(cents);
  const s = `$${Math.floor(abs / 100).toLocaleString('en-US')}.${String(abs % 100).padStart(2, '0')}`;
  return cents < 0 ? `-${s}` : s;
}

async function api(path, options) {
  const res = await fetch(path, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || 'Request failed.'), { fields: body.fields });
  return body;
}

function showMessage(text, ok) {
  msg.textContent = text;
  msg.className = `message ${ok ? 'ok' : 'bad'}`;
}

function clearErrors() {
  form.querySelectorAll('.err').forEach((e) => (e.textContent = ''));
  form.querySelectorAll('.invalid').forEach((e) => e.classList.remove('invalid'));
}

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function renderSettlement(s) {
  $('total').textContent = fmt(s.total_cents);
  $('share').textContent = fmt(s.fair_share_cents);

  const box = $('balances');
  box.replaceChildren();
  const maxAbs = Math.max(1, ...s.balances.map((b) => Math.abs(b.balance_cents)));
  for (const b of s.balances) {
    const dir = b.balance_cents > 0 ? 'owed' : b.balance_cents < 0 ? 'owes' : '';
    const row = el('div', undefined, 'bal-row');
    row.append(el('span', b.name, 'bal-name'));
    const track = el('div', undefined, 'bal-track');
    if (dir) {
      const bar = el('div', undefined, `bal-bar ${dir}`);
      bar.style.width = `${(Math.abs(b.balance_cents) / maxAbs) * 50}%`;
      track.append(bar);
    }
    row.append(track);
    const label = dir === 'owed' ? `is owed ${fmt(b.balance_cents)}` : dir === 'owes' ? `owes ${fmt(-b.balance_cents)}` : 'settled';
    row.append(el('span', label, `bal-amt ${dir}`));
    box.append(row);
  }

  const list = $('transfers');
  list.replaceChildren();
  s.transfers.forEach((t) => list.append(el('li', `${t.from} pays ${t.to} ${fmt(t.amount_cents)}`)));
}

function renderExpenses(rows) {
  const body = $('expense-rows');
  body.replaceChildren();
  $('empty').hidden = rows.length > 0;
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.append(el('td', r.expense_date), el('td', r.description), el('td', r.paid_by), el('td', fmt(r.amount_cents), 'num'));
    const td = document.createElement('td');
    const del = el('button', 'Delete', 'link');
    del.type = 'button';
    del.setAttribute('aria-label', `Delete ${r.description}`);
    del.addEventListener('click', () => deleteExpense(r.id));
    td.append(del);
    tr.append(td);
    body.append(tr);
  }
}

async function refresh() {
  const [expenses, settlement] = await Promise.all([api('/api/expenses'), api('/api/settlement')]);
  renderExpenses(expenses);
  renderSettlement(settlement);
}

async function deleteExpense(id) {
  try {
    await api(`/api/expenses/${id}`, { method: 'DELETE' });
    showMessage('Expense deleted.', true);
  } catch (err) {
    showMessage(err.message, false);
  }
  await refresh();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors();
  const btn = $('save-btn');
  btn.disabled = true;
  btn.textContent = 'Saving…';
  const data = Object.fromEntries(new FormData(form));
  try {
    const saved = await api('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    showMessage(`Saved ${fmt(saved.amount_cents)} for ${saved.description}.`, true);
    form.elements.description.value = '';
    form.elements.amount.value = '';
    await refresh();
  } catch (err) {
    showMessage(err.fields ? 'Fix the highlighted fields.' : err.message, false);
    for (const [name, text] of Object.entries(err.fields || {})) {
      form.querySelector(`.err[data-for="${name}"]`).textContent = text;
      form.elements[name].classList.add('invalid');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save expense';
  }
});

async function init() {
  form.elements.expense_date.value = new Date().toISOString().slice(0, 10);
  try {
    const roommates = await api('/api/roommates');
    const sel = form.elements.roommate_id;
    sel.append(new Option('Choose…', ''));
    roommates.forEach((r) => sel.append(new Option(r.name, r.id)));
    await refresh();
  } catch (err) {
    $('balances').textContent = 'Could not load data. Is the server running?';
  }
}
init();
