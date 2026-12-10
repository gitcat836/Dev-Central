# Dev Central

Hey! This is my project: **Dev Central**, a website where people can learn about my development services, request work, pay for orders, and get in touch. This repository contains the website and its Node.js backend.

The source is public on [GitHub](https://github.com/gitcat836/Dev-Central). GitHub stores the code; a hosting provider runs the website.

## What’s in the project

- **Service website:** home, pricing and checkout, showcase, contact, and application pages.
- **Customer features:** accounts, a cart, order history, receipts, and giveaway pages.
- **Staff tools:** review orders, accounts, contact messages, applications, and giveaways.
- **Policies:** Terms of Service, Privacy Policy, and Refund Policy.
- **Frontend:** HTML pages, shared styles in `css/style.css`, and browser code in `public/js/`.
- **Backend:** `server.js` runs the Express API, account sessions, Stripe checkout and webhooks, contact/application handling, and staff API.
- **Persistence:** local development uses JSON files; Vercel uses PostgreSQL through `DATABASE_URL`.
- **Build/deployment:** Vite configuration in `vite.config.mjs`, Vercel settings in `vercel.json`, and an optional paid Render Blueprint in `render.yaml`.

## Run locally

You need Node.js **22.12 or newer** and npm.

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Open the address Vite prints (normally `http://localhost:5173`). The Vite development server forwards `/api` requests to the Express backend on port `3000`.

By default, local development stores data in JSON files in the project folder. `DATABASE_URL` is optional locally. If you set it, API requests will use that database instead, so only do so when you intend to use that database.

To run the production build locally:

```powershell
npm run build
npm start
```

Then open `http://localhost:3000`.

## Deploy on Vercel with Neon PostgreSQL

Vercel serves the built multi-page site and runs the Express API as a serverless function. The API needs a database because Vercel’s function filesystem is not persistent. This project uses a PostgreSQL JSONB table; the app creates the table when the first API request arrives.

### 1. Create a database

1. Create a PostgreSQL project with [Neon](https://neon.com/). Its Free plan may work for a small project, subject to Neon's current storage, compute, and usage limits.
2. In Neon, choose **Connect** and copy the **pooled** connection string.
3. Keep the connection string private. You’ll add it as `DATABASE_URL` in Vercel; do not commit it to GitHub.

Neon Free compute can suspend when idle, so the first API request after a quiet period may take longer. Vercel’s Hobby limits and terms can also change; check that the plan is suitable for your intended use before accepting live payments.

### 2. Import and deploy the GitHub project

1. In Vercel, choose **Add New → Project** and import `gitcat836/Dev-Central` from GitHub.
2. Use the repository root and the Vite framework preset. `vercel.json` sets the build command to `npm run build` and the output directory to `dist`.
3. Add the environment variables below for **Production**, and add them to Preview if you want preview deployments to have a separate test setup.
4. Deploy. The website’s pages are static files; `/api/*` requests are handled by the Express function in `api/`.

### 3. Set Vercel environment variables

Add these in **Project Settings → Environment Variables**. Use **test-mode** Stripe values first.

| Variable | Required for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | All Vercel API data | Use the pooled PostgreSQL connection string from Neon. |
| `SITE_URL` | Checkout redirects and secure session cookies | The public site URL, including `https://`, with no trailing slash. |
| `STAFF_PW` | Staff panel access | Use a long, unique password. |
| `STRIPE_SECRET_KEY` | Creating checkouts | Start with a Stripe test secret key (`sk_test_...`). |
| `STRIPE_WEBHOOK_SECRET` | Recording confirmed payments | Create the webhook after the site is deployed. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email notifications | Optional. Contact messages and applications are still saved in the database without SMTP. |
| `CONTACT_TO_EMAIL` | Notification recipient | Optional; the server has a default recipient. |
| `DISCORD_WEBHOOK_URL` | Application notifications in Discord | Optional. Keep the webhook URL secret. |

`STRIPE_PUBLISHABLE_KEY` in `.env.example` is not currently used by the checkout frontend. Never place Stripe secret keys, database URLs, SMTP passwords, staff passwords, or Discord webhook URLs in browser code or GitHub.

### 4. Move existing local data (optional)

Vercel will not receive your local account or order data automatically. If you want to migrate it:

1. Back up the local JSON files you want to keep.
2. Put the Neon connection string in your local `.env` as `DATABASE_URL`.
3. Run this from the project folder:

   ```powershell
   npm run db:migrate-local
   ```

The script imports existing JSON files only when the matching key is not already in the database; it will not overwrite existing database entries. It can transfer personal account, order, and support data, so run it only if you intend to upload that data to your Neon project. The JSON files remain local and must never be committed.

### 5. Connect Stripe

1. In Stripe test mode, create a webhook endpoint at `https://YOUR-DOMAIN/api/stripe/webhook`.
2. Subscribe it to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, and `checkout.session.async_payment_failed`.
3. Copy the endpoint signing secret (`whsec_...`) into Vercel as `STRIPE_WEBHOOK_SECRET`, then redeploy.
4. Test a complete checkout and confirm the paid order appears in the customer account and Staff panel.
5. Before taking live payments, switch to live Stripe keys and configure the corresponding live-mode webhook. Test and live modes have different signing secrets.

### 6. Connect your domain and DNS

In Vercel, add your domain under **Project Settings → Domains** and follow the DNS records Vercel gives you. If Vercel is already managing your DNS, add or update the website records there; don’t remove email records such as MX records. Once the domain is active, set `SITE_URL` to the final canonical HTTPS address and redeploy.

## Important hosting and data notes

- Vercel Functions run on demand; this is not a permanently running Node process. The static pages are served through Vercel’s CDN.
- Neon’s free database and Vercel’s free plan have usage limits and may have cold starts. Free-tier terms and quotas can change.
- API requests use a database transaction to preserve the existing JSON-collection behavior. This is intended for a small, low-traffic site, not a high-throughput store.
- Use Stripe test mode until the account, checkout, webhook, and order flows have all been tested.
- Review the Terms, Privacy Policy, and Refund Policy and replace general operator details with the correct legal identity and jurisdiction before launch.
- Set up database backups and check that the Privacy Policy accurately describes the hosting, database, payment, and email providers you actually use.

## Alternative: Render

The `render.yaml` Blueprint remains available for the original Express + JSON-file setup. It requires a paid always-on service and persistent disk to keep data across restarts. Render Free can be used for a demo, but it sleeps when idle and cannot keep this app’s local JSON data safely.
