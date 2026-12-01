// Usage:
//   node scripts/seed.js          -> clean database + 3 roommates + sample expenses (used by the tests)
//   node scripts/seed.js --clean  -> clean database + 3 roommates only (empty-state demo)
const db = require('../db');

const clean = process.argv.includes('--clean');
const roommates = ['Alex', 'Blake', 'Casey'];
const expenses = [
  { who: 'Alex', description: 'Groceries', cents: 9000, date: '2026-11-03' },
  { who: 'Blake', description: 'Electric bill', cents: 6000, date: '2026-11-10' },
];

db.transaction(() => {
  db.exec('DELETE FROM expenses; DELETE FROM roommates; DELETE FROM sqlite_sequence;');
  const addRoommate = db.prepare('INSERT INTO roommates (name) VALUES (?)');
  roommates.forEach((n) => addRoommate.run(n));
  if (!clean) {
    const find = db.prepare('SELECT id FROM roommates WHERE name = ?');
    const addExpense = db.prepare(
      'INSERT INTO expenses (roommate_id, description, amount_cents, expense_date) VALUES (?, ?, ?, ?)'
    );
    expenses.forEach((e) => addExpense.run(find.get(e.who).id, e.description, e.cents, e.date));
  }
})();

console.log(clean ? 'Database reset: 3 roommates, no expenses.' : 'Database seeded: 3 roommates, 2 expenses.');
