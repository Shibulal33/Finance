# Ledger

Personal finance and debt management for money you owe, money you borrow, daily expenses, and repayments. Amounts are stored as integer paise. Dates and monthly totals use the Asia/Kolkata calendar.

## Features

- Dashboard with current total debt, debt excluding loan and gold, and the selected month's expenses
- Two debt-history charts built from transaction dates, not from today's balance copied backwards
- Money taken creates one linked debt, so the borrowed amount is counted once
- Credit card purchases are expenses and increase a card debt; paying the bill is Debt Paid and is not an expense
- Debt, expense, and transaction pages with search, filters, and pagination
- Email login, hashed passwords, and an httpOnly session cookie
- Every query is limited to the signed-in user

## Local setup

1. Use Node.js 20 or newer.
2. Copy the environment file and fill in real values:

```bash
cp .env.example .env.local
```

3. Install and run:

```bash
npm install
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) and create an account.

`MONGODB_URI` must point at a replica set. MongoDB Atlas clusters are replica sets, which is what the repayment and debt updates use so a payment and its balance change commit together. A standalone MongoDB server will reject those transactions.

`AUTH_SECRET` must be at least 32 characters. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Neither value is read by client components.

## Scripts

- `npm run dev` starts the app
- `npm test` runs the calculation tests
- `npm run build` creates the production build
- `npm run lint` runs ESLint

## Deploy on Vercel

1. Push the repository to GitHub or another host Vercel can import.
2. Import the project in Vercel. The framework preset is Next.js. No extra build command is required.
3. In the project settings, add the same environment variables as `.env.example`:
   - `MONGODB_URI`
   - `AUTH_SECRET`
4. Deploy. The Mongo connection is cached on the serverless instance, and nothing is stored on the local filesystem.
5. After the first deploy, open the site and register. Balances stay empty until you add records.

Set both variables for Production, Preview, and Development if you use Vercel preview deployments.

## Calculation checks

`npm test` covers:

- Rupee strings such as `2099.99` become exact paise, including values that binary floating point mishandles
- Month boundaries in India time, including December to January
- A loan, gold, EMI, and other debt, with a March repayment still showing the full February balance
- A credit card purchase counted as an expense and as debt, then a bill payment counted only as debt paid
- Borrowed money posted once
- An unlinked debt payment left out of both debt series
- Payments that would exceed the outstanding balance, and Paid status only at a zero balance

Debt excluding loan and gold is the outstanding balance of EMI and Other. Monthly expense, money taken, and debt paid use the transaction date inside the selected calendar month. Record creation time is not used.

Interest rates and due dates are stored for reference. Interest is not added to the balance.

Money you pay for someone else and expect back is not tracked in this version.
