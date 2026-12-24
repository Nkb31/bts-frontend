# BTS · Banking dashboard

[Open the live app](https://bts-frontend-peach.vercel.app) · [Backend repository](https://github.com/Nkb31/bank-transaction-system) · [Seeded demo](https://github.com/Nkb31/bank-transaction-system/blob/main/OPERATIONS.md#local-walkthrough)

A React client for exploring a simulated bank ledger. Use it to follow a transfer from the payment form to account history, see how spending changes over time and investigate unusual transfers with a reviewer account.

**Use fictional information only.** The hosted demo does not move real money. New accounts can start with zero balance. The local demo includes synthetic funds, 25 transfers and a reviewer login.

## Explore the app

| Destination | What to try |
| --- | --- |
| [Dashboard](https://bts-frontend-peach.vercel.app/dashboard) | Create an account, switch between accounts, inspect balances and search recent activity. |
| **Ask BTS** | Ask “Net flow last month” or “How much did I spend on food last month?” The assistant reads financial summaries and cannot move money. |
| [Planning](https://bts-frontend-peach.vercel.app/plans) | Set a budget or savings goal, inspect recurring payments, download a statement and compare statement totals. |
| [Manage](https://bts-frontend-peach.vercel.app/banking) | Set up an authenticator, sign out other devices, freeze an account, schedule a payment or open a dispute. |
| [Reviews](https://bts-frontend-peach.vercel.app/reviews) | Authorized reviewers can prioritize cases, inspect model explanations, explore the transfer network and retry failed analytics. |

### Find your BTS user ID

1. Sign in and open **Manage → Security**.
2. Choose **Copy ID** under **Your BTS user ID**. If clipboard permission is unavailable, select the text and copy it manually.
3. Share the ID privately with the administrator if requesting reviewer access. The administrator verifies your identity and configures access on the backend.

Your user ID is different from a bank account ID. Never share a password, sign-in token, authenticator secret or recovery code. The **Reviews** navigation item appears only for approved users.

### Sign-in and recovery

Authenticator apps work independently of email. Save your recovery codes when enabling the authenticator. Changing this setting signs out all sessions. Email verification, email login codes and password reset require a configured sender on the API. These features are currently disabled on the public demo.

### Button feedback and reduced motion

During sign-in, account creation, transfers and payment updates, the submit button shows a status such as “Signing you in...” or “Sending…” and stays disabled while the request is pending. If you enable reduced motion on your device, the status text remains visible without the animated line.

### Statement privacy

The [statement reader](src/services/readStatement.js) uses PDF.js and Tesseract in the browser. It accepts an English INR statement in PDF, PNG or JPEG format, up to 10 MB and ten PDF pages. The reader processes the selected file locally. Review the extracted amounts before relying on them. OCR can misread decimal points or digits.

## Run locally

Install Node.js 22 and npm. For a local backend, keep both repositories in sibling directories named `BTS` and `BTS-frontend`. Follow the [API setup](https://github.com/Nkb31/bank-transaction-system#develop-against-your-own-database) to start Express on port 3000.

```sh
git clone https://github.com/Nkb31/bts-frontend.git BTS-frontend
cd BTS-frontend
npm ci
```

Create `.env.local` in this directory **before starting Vite**.

```dotenv
VITE_API_URL=http://localhost:3000
```

Run `npm run dev` and open [localhost:5173](http://localhost:5173). The backend must allow that origin in `FRONTEND_URL`. Restart Vite after changing the API URL.

If `VITE_API_URL` is missing, the [API client](src/services/api.js) falls back to the hosted Render API. Check this setting before testing writes. Vite embeds client variables in the browser bundle. Keep database credentials, mail keys, ML tokens and signing secrets on the backend.

For a disposable walkthrough, run `npm run demo` from the **backend** after completing its [setup instructions](https://github.com/Nkb31/bank-transaction-system#run-the-seeded-demo). It builds this client, starts local services, and prints a temporary reviewer login. It does not require a separate Vite server.

## Code map

| Area | Entry point |
| --- | --- |
| Navigation and routes | [App.jsx](src/App.jsx) |
| Transfers and analytics | [Dashboard.jsx](src/pages/Dashboard.jsx) · [TransferPanel.jsx](src/components/TransferPanel.jsx) |
| Account security and scheduled payments | [Banking.jsx](src/pages/Banking.jsx) |
| Financial planning | [Plans.jsx](src/pages/Plans.jsx) |
| Review queue and live screening | [Reviews.jsx](src/pages/Reviews.jsx) · [PaymentStream.jsx](src/components/PaymentStream.jsx) |
| API and live updates | [Axios client](src/services/api.js) · [Event stream](src/services/live.js) |

## Verify and deploy

```sh
npm run lint
node --test
npm run build
npm run preview
```

The statement tests check merchant recognition and totals down to the paise. Run `npm run test:e2e` in the backend repository for an isolated Chrome test covering login, posting and reviewer replay.

Vercel builds the Vite project from `main` and serves `dist`. Set `VITE_API_URL` for each environment before building. [vercel.json](vercel.json) serves the app on direct visits to nested routes. The [CI workflow](.github/workflows/verify.yml) also checks the Nginx container and the `/reviews` route.

If the dashboard appears slow on the first visit, the free API or model service may be waking up. If a payment result is unclear, check account activity before retrying.

## Author

**Nishanta Kumar Bhuyan** · Electronics & Communication Engineering, NIT Silchar
