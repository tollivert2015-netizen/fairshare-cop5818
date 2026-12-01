# FairShare: Roommate Expense Tracker

COP 5818 Final Project. Roommates log shared household expenses, the app splits the total equally,
and the page shows each person's balance and who should pay whom.

Stack: HTML/CSS/JavaScript, Node.js + Express, file-backed SQLite (better-sqlite3).
Currency: US dollars, stored as integer cents. All data is fictional.

## Essential features
1. Add an expense (description, amount, date, who paid) with server-side validation.
2. List all expenses; delete a mistaken one.
3. Total spending and equal fair share per roommate.
4. Per-person balance (paid minus share) and suggested payments.

## Prerequisites
- Node.js 20 or newer (check with `node -v`)
- npm (comes with Node)

## Install and run
```bash
npm install            # installs dependencies, creates package-lock.json
npm run seed           # creates data/fairshare.db with sample data
npm start              # http://localhost:3000
```
The database file is created automatically at `data/fairshare.db` (schema in `schema.sql`).
Change the port or file with environment variables (see `.env.example`), e.g. `PORT=4000 npm start`.

## Sample data and clean starts
- `npm run seed` resets the database to: roommates Alex, Blake, Casey; Alex paid $90.00 (Groceries, 2026-11-03); Blake paid $60.00 (Electric bill, 2026-11-10).
  Expected result: total $150.00, share $50.00 each, Alex +$40.00, Blake +$10.00, Casey -$50.00.
- `npm run reset-db` resets to the three roommates and no expenses (empty-state demo).
- Stop the server before running either command.

## Money handling and rounding
- Amounts are parsed from text ("12.34") into integer cents; floats are never used for money.
- Each expense must be from $0.01 to $100,000.00 (both ends accepted) with at most 2 decimals.
- Split rule: `base = floor(total / roommates)`; the `total % roommates` leftover cents go one each to the first roommates by id.
  Shares always add up exactly to the total. Example: $100.00 among 3 = $33.34, $33.33, $33.33.
- Balance = amount paid minus share. Positive means the person is owed money.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/roommates | List roommates (fills the dropdown) |
| GET | /api/expenses | List expenses, newest first |
| POST | /api/expenses | Validate and save an expense (201, or 400 with field errors) |
| DELETE | /api/expenses/:id | Delete an expense (404 if it does not exist) |
| GET | /api/settlement | Total, fair share, balances, suggested payments |

POST body: `{ "description": "Groceries", "amount": "90.00", "roommate_id": 1, "expense_date": "2026-11-03" }`

## Tests
Automated math checks (optional): `npm test`

Manual tests (run `npm run seed` first, then `npm start`; the full table is in the report):
| ID | Action | Expected |
|---|---|---|
| T1 | Add $12.50 "Soap" paid by Casey in the browser | Row appears, total becomes $162.50, no reload |
| T2 | Fresh seed, view balances | Total $150.00; share $50.00; Alex +$40.00; Blake +$10.00; Casey -$50.00 |
| T3 | Blank description; then amount -15 | Each rejected with a 400 and a message under the field |
| T4 | Amount 0.01, then 0.00 | 0.01 saved; 0.00 rejected |
| T5 | `npm run reset-db`, add $100.00 by Alex | Shares $33.34 / $33.33 / $33.33; balances sum to $0.00 |
| T6 | `curl -X DELETE localhost:3000/api/expenses/9999`; also view page after reset-db | 404 "not found"; page says "No expenses yet" |
| T7 | Add an expense, stop the server (Ctrl+C), `npm start`, refresh | Same expenses and balances |

## Known limitations
- No user accounts; anyone using the page can add or delete expenses.
- Equal splits only, one currency, no editing of an expense (delete and re-add).
- Roommates are fixed by the seed script; there is no screen to add roommates.
