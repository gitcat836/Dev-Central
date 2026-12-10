# Dev Central Website — Setup Guide

## 1. What I built for you
- `index.html` — Home: hero, how it works, pricing preview, features, FAQ, Discord CTA, footer
- `payment.html` — Pricing (Starter / Mainstyle / Premium / Boost) + Stripe Checkout + pay with invites/boosts via Discord
- `contact.html` — Contact box that auto-emails `Devcentral10@hotmail.com`
- `apply.html` — Applications: Developer + Tester (must be in Discord). Promoter = Coming Soon placeholder
- `css/style.css` — Full dark dev theme matching your DC logo
- `js/main.js` — Navbar, animations, Stripe frontend, forms
- `server.js` — Backend: Stripe + contact email sender
- `.env.example` — Keys you need to fill in

## 2. Run it locally
```powershell
cd "c:\Users\ayesh\Documents\Coding\Big Projects\Dev Central\Website"
npm install
# copy env
copy .env.example .env
# edit .env with your keys (see below)
npm start
```
Then open http://localhost:3000

## 3. Stripe setup (for real payments)
1. Create account at https://stripe.com
2. Get a test `STRIPE_SECRET_KEY` from Developers > API keys and put it in `.env` locally or the hosting provider's environment settings. Never put the secret key in browser JavaScript or commit it to Git. This checkout flow creates sessions on the server; it does not currently use a publishable key in the frontend.
3. In `server.js` the available builds and amounts are listed in `PRICE_MAP`:
   - Starter £3-£5, Mainstyle £8-£12, Premium £15-£25
   - You can change exact amounts in `server.js` -> PRICE_MAP
4. After deployment, create a Stripe webhook for `https://YOUR-DOMAIN/api/stripe/webhook` and subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, and `checkout.session.async_payment_failed`. Put the endpoint's signing secret (`whsec_...`) in `STRIPE_WEBHOOK_SECRET`.
5. Test a complete checkout and verify the resulting order appears in the account and Staff panel. Only switch to a live `sk_live_` key after test payments and webhook delivery work.

Without keys, the site still works — it will show a friendly error + fallback to Discord payment.

## 4. Contact box email setup (auto-email to Devcentral10@hotmail.com)
This uses Gmail/Hotmail via Nodemailer. Easiest: use a Gmail App Password.

In `.env`:
```
CONTACT_TO_EMAIL=Devcentral10@hotmail.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your.email@gmail.com
SMTP_PASS=your-app-password
```
Or for Hotmail/Outlook:
```
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=Devcentral10@hotmail.com
SMTP_PASS=your-password
```
If you don't set SMTP yet, messages will still save to `messages.json` and show success, so you won't lose anything.

## 5. Applications — where do they go?
Right now they save to `applications.json` + try to email you.
Later tell me:
- Promoter questions
- Where to send apps (Discord webhook? Email? Google Sheet?)
I left a hook in `server.js` -> `/api/apply` where we can add Discord webhook in 2 lines once you give me the webhook URL.

Requirement enforced: checkbox "I am in the Dev Central Discord" + Discord username required. Form will not submit without it.

## 6. Ideas to fill the site (since it feels empty)
I already added starters for these — tell me what to expand:
1. **Showcase / Portfolio** — past code deliveries, before/after
2. **Reviews** — Discord vouches, star ratings
3. **How it works** — 1 Request > 2 Review > 3 Pay (invites/money/boost) > 4 Delivery
4. **FAQ** — how long does it take? refunds? what languages? do you do Roblox/Lua, JS, Python?
5. **Rules** — no leaking, payment first, etc.
6. **Team** — who are the devs/testers
7. **Stats bar** — orders done, members, rating
8. **Request form** — detailed code request modal (language, deadline, description)
9. **Status tracker** — pending / in progress / done
10. **Blog / Tutorials** — free snippets to attract invites

Tell me your Discord invite link + socials and I'll wire all buttons.

## 7. Deploy always-on with Render
This app currently needs a long-running Node server and writable storage. The included `render.yaml` deploys it as a Render web service and mounts a persistent disk at `/var/data`. Keep it to one instance because the app stores data in JSON files.

1. Put the project in a private GitHub repository. Check `.gitignore` first: do not commit `.env`, account data, sessions, orders, applications, or messages.
2. In Render, choose **New → Blueprint** and connect the repository. Render reads `render.yaml`; the paid Starter service and persistent disk keep the server running and its data across deploys.
3. Set `SITE_URL` to the service's HTTPS URL, set a new strong `STAFF_PW`, and add your Stripe and SMTP credentials in Render's environment settings. Start with Stripe test keys.
   The Staff panel shows recorded orders and the support inbox for contact messages and applications. It does not show whether provider credentials are configured.
4. Existing local JSON data is **not** copied to the new disk automatically. The disk starts empty. If you need existing accounts, orders, or other records, migrate only the files you want using a secure method; never commit them to Git.
5. To use your own domain, add it in the Render service settings. You can keep DNS hosted by Vercel: add the exact DNS records Render provides in Vercel's DNS settings, then set `SITE_URL` to your final HTTPS domain. Render serves the site and API; Vercel only manages DNS.

The free Render tier is not suitable for this setup because it sleeps and does not provide the persistent disk this JSON-backed app needs. Fully hosting on Vercel would require replacing the file storage with a database and adapting the backend to serverless functions.

## 8. Before accepting real orders
- Replace the general operator description in the legal pages with the correct legal/business identity and jurisdiction details required where you operate.
- Confirm the Privacy Policy lists the actual hosting, email, payment, and other providers used in production.
- Have the refund and consumer-facing terms reviewed for the laws that apply to your business and customers.
- Verify all testimonials, turnaround estimates, revision commitments, giveaway rules, and portfolio permissions.
- Test Stripe checkout, webhook delivery, email notifications, and refund handling with test transactions.
- Set up and test backups for the Render persistent disk before storing customer records there.
