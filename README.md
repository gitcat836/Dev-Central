# Dev Central

Hey! This is my project: **Dev Central**, a website where people can learn about my development services, request work, pay for orders, and get in touch. This repository contains the website and its Node.js backend.

The source is public on [GitHub](https://github.com/gitcat836/Dev-Central). GitHub stores the code; the site itself needs to be deployed to a web host to be available online.

## What’s in the project

- **Service website:** home, pricing and checkout, showcase, contact, and application pages.
- **Customer features:** accounts, a cart, order history, receipts, and giveaway pages.
- **Staff tools:** review orders, accounts, contact messages, applications, and giveaways.
- **Policies:** Terms of Service, Privacy Policy, and Refund Policy.
- **Frontend:** HTML pages, shared styles in `css/style.css`, and browser code in `public/js/`.
- **Backend:** `server.js` runs the Express API, account sessions, Stripe checkout and webhooks, contact/application handling, and staff API.
- **Build and hosting:** Vite configuration in `vite.config.mjs`, npm scripts in `package.json`, and a Render Blueprint in `render.yaml`.

The server stores accounts, orders, messages, and other records as JSON files. On Render, those files belong on the persistent disk; they are not included in this repository.

## Run it on your computer

You need Node.js **22.12 or newer** and npm.

```powershell
npm ci
Copy-Item .env.example .env
```

Edit `.env` before using the features that need credentials. Replace `STAFF_PW` with a strong, unique password. Keep `.env` private: it contains credentials and is excluded from Git.

For development, start the backend and Vite frontend together:

```powershell
npm run dev
```

Open the local address Vite prints (normally `http://localhost:5173`). The Vite development server forwards `/api` requests to the backend on port `3000`.

To try the same built app that runs in production:

```powershell
npm run build
npm start
```

Then open `http://localhost:3000`.

## Publish the site with Render

The GitHub repository is already published, but that alone does not run the website. This app needs a continuously running Node.js server and persistent writable storage, so the included Render Blueprint is the intended deployment. It creates a paid Starter web service and a 1 GB persistent disk mounted at `/var/data`.

1. Sign in to Render and create a **Blueprint** from `gitcat836/Dev-Central`. Render reads `render.yaml` from the repository root.
2. Set the environment values listed below in Render. For the first deployment, `SITE_URL` can be the HTTPS URL Render assigns to the service.
3. Deploy and wait for the build to finish. The Blueprint runs `npm ci`, `npm run build`, and `npm start`.
4. Open the Render URL and test the public pages, account flow, Staff panel, contact form, and checkout before accepting real payments.
5. Add a custom domain in the Render service settings if you have one. Copy the exact DNS records Render provides into your DNS provider. If Vercel hosts your DNS, keep using it for DNS only; Render still runs the site and API. Update `SITE_URL` to the final HTTPS domain after it is connected.

### Environment values

Set secrets in Render’s environment settings, not in source files or GitHub.

| Variable | Required for | Notes |
| --- | --- | --- |
| `SITE_URL` | Correct checkout redirects and secure production cookies | Use the full public URL, including `https://`, with no trailing slash. |
| `STAFF_PW` | Staff panel access | Use a long, unique password; do not reuse an account password. |
| `STRIPE_SECRET_KEY` | Creating Stripe checkouts | Start with a Stripe **test** secret key (`sk_test_...`). Use a live key only after testing. |
| `STRIPE_WEBHOOK_SECRET` | Recording confirmed Stripe payments | Create the webhook after the site is deployed; see below. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email notifications | Use credentials for an SMTP mailbox or app password. Email is optional; submissions are still saved for the Staff inbox if email is not configured. |
| `CONTACT_TO_EMAIL` | Choosing where contact/application notifications are sent | Optional; the server has a default recipient. |
| `DISCORD_WEBHOOK_URL` | Optional application notifications in Discord | Keep the webhook URL secret. |
| `DATA_DIR` | Persistent customer and order data | The Render Blueprint sets this to `/var/data`; do not point it at the repository. |
| `PORT` | Web server port | Render supplies this automatically. |

`STRIPE_PUBLISHABLE_KEY` in `.env.example` is not currently needed by the checkout frontend. Never put a Stripe secret key, SMTP password, staff password, or Discord webhook URL in browser code or commit it to Git.

### Configure Stripe

1. Create a webhook endpoint in Stripe for `https://YOUR-DOMAIN/api/stripe/webhook`.
2. Subscribe it to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, and `checkout.session.async_payment_failed`.
3. Copy that endpoint’s signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET` in Render, then redeploy if needed.
4. Run a complete test-mode checkout and confirm the paid order appears in the customer account and Staff panel.
5. When ready to take real payments, change to live-mode Stripe credentials and create/configure the matching **live-mode** webhook. Test and live mode have different keys and webhook signing secrets.

### Email and stored submissions

Configure the SMTP variables if you want email notifications. Contact messages and applications are also saved on the persistent disk and can be reviewed in the Staff panel, so email is not required for submissions to be retained. Verify that email delivery works with a real test submission before relying on notifications.

## Before launch

- Replace the general operator details in the legal pages with the correct business identity and jurisdiction information. Check that the policies accurately describe the real service and comply with the laws that apply to you.
- Confirm the Privacy Policy reflects the hosting, payment, email, and other providers actually used.
- Test account creation/sign-in, order history, checkout, Stripe webhook delivery, the Staff panel, contact messages, applications, and email notifications (if enabled).
- Keep Stripe in test mode until the full checkout and webhook flow works. Then configure live keys and the live webhook.
- Confirm `SITE_URL` matches the final HTTPS domain and test the DNS/domain setup.
- Set up and test backups for the Render persistent disk. Keep the service to one instance: this app uses local JSON files and is not designed for multiple instances.
- Do not upload `.env`, customer/account JSON files, logs, or local data to GitHub. `.gitignore` excludes these files, but check staged files before publishing.

The free Render tier is not suitable for this setup because it sleeps and does not provide the persistent disk this JSON-backed app needs. Hosting the app fully on Vercel would require replacing file storage with a database and adapting the backend to serverless functions.
