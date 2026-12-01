const path = require('path');
const express = require('express');
const db = require('./db');
const { parseDollarsToCents, computeSettlement } = require('./money');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const getRoommates = () => db.prepare('SELECT id, name FROM roommates ORDER BY id').all();
const getExpenses = () =>
  db.prepare(
    `SELECT e.id, e.roommate_id, r.name AS paid_by, e.description, e.amount_cents, e.expense_date
       FROM expenses e JOIN roommates r ON r.id = e.roommate_id
      ORDER BY e.expense_date DESC, e.id DESC`
  ).all();

function validDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

app.get('/api/roommates', (req, res) => res.json(getRoommates()));

app.get('/api/expenses', (req, res) => res.json(getExpenses()));

app.post('/api/expenses', (req, res) => {
  const { description, amount, roommate_id, expense_date } = req.body || {};
  const fields = {};

  const desc = typeof description === 'string' ? description.trim() : '';
  if (!desc) fields.description = 'Description is required.';
  else if (desc.length > 100) fields.description = 'Description must be 100 characters or fewer.';

  const cents = parseDollarsToCents(amount);
  if (cents === null) fields.amount = 'Enter an amount from $0.01 to $100,000.00 with at most 2 decimals.';

  const rid = Number(roommate_id);
  if (!Number.isInteger(rid) || !db.prepare('SELECT 1 FROM roommates WHERE id = ?').get(rid)) {
    fields.roommate_id = 'Choose who paid.';
  }

  if (!validDate(expense_date)) fields.expense_date = 'Enter a valid date (YYYY-MM-DD).';

  if (Object.keys(fields).length) return res.status(400).json({ error: 'Validation failed.', fields });

  const info = db
    .prepare('INSERT INTO expenses (roommate_id, description, amount_cents, expense_date) VALUES (?, ?, ?, ?)')
    .run(rid, desc, cents, expense_date);
  res.status(201).json({ id: info.lastInsertRowid, description: desc, amount_cents: cents, roommate_id: rid, expense_date });
});

app.delete('/api/expenses/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Expense id must be a positive integer.' });
  const info = db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: `Expense ${id} not found.` });
  res.json({ deleted: id });
});

app.get('/api/settlement', (req, res) => res.json(computeSettlement(getRoommates(), getExpenses())));

// Bad JSON bodies and unexpected errors -> clear JSON responses
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON.' });
  console.error(err);
  res.status(500).json({ error: 'Unexpected server error.' });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`FairShare running at http://localhost:${PORT}`));
}
module.exports = app;
