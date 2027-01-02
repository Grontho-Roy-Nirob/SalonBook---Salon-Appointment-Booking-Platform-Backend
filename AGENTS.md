# AGENTS.md

## Run
- Single-file Node/Express ESM app (`"type": "module"`): `index.js` is the entrypoint and contains all routes. Start with `node index.js` — there is no `start` script.
- `npm install` needs Node >= 20.19 (`mongodb` 7.10). `npm test` is a stub that exits 1; there are no tests, lint, typecheck, build, or CI configs.

## Environment & startup
- `import "dotenv/config"` loads `.env` automatically. Needs `MONGODB_URI`; `PORT` defaults to 8000 and `MONGODB_DB` to `salon-booking`.
- `index.js` runs a top-level `await connectToMongoDB()` at import time. `connectToMongoDB()` swallows connection errors and returns `undefined`, so `mongoClient.db(...)` then crashes with a TypeError — a bad or unreachable `MONGODB_URI` kills startup, even if you only import `app`.
- `.env` is gitignored but present locally with live Atlas credentials; don't commit or echo it.

## Data & API conventions
- Four collections: `user` (singular), `services`, `appointments`, `transactions`.
- No auth middleware: all `/admin/*` routes are unguarded, and customer/admin identity comes from IDs in URL params or request body. Don't assume a logged-in user on `req`.
- Public `/services` GETs filter `status: "active"`; `/admin/services` GET returns all. `appointments.status` moves `pending` → `confirmed` / `cancelled` (customer cancel requires `pending`; admin cancel allows `pending` or `confirmed`). New appointments snapshot `servicePrice` and set `paymentStatus: "unpaid"`.
- `/transactions/*` are read-only. The "Stripe Transaction Management" section is just a comment — no Stripe SDK or payment-creation endpoint exists.
