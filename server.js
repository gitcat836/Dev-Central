/* Dev Central - backend (Stripe checkout, contact, applications, staff) */
require('dotenv').config();

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const Stripe = require('stripe');

const PORT = Number(process.env.PORT) || 3000;
const SITE_URL = (process.env.SITE_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const DATA_DIR = path.resolve(process.env.DATA_DIR || __dirname);
fs.mkdirSync(DATA_DIR, { recursive: true });

const stripeKey = String(process.env.STRIPE_SECRET_KEY || '').trim();
const stripeReady = /^sk_(test|live)_/.test(stripeKey) && !/REPLACE/i.test(stripeKey);
const stripe = stripeReady ? new Stripe(stripeKey) : null;
const stripeWebhookSecret = String(process.env.STRIPE_WEBHOOK_SECRET || '').trim();
const stripeWebhookReady = stripeReady && /^whsec_/.test(stripeWebhookSecret);

/* prices are in pence (GBP). Add/change a build here and in payment.html. */
const PRICE_MAP = {
  starter_low: { amount: 300, name: 'Starter — Quick Fix' },
  starter_4: { amount: 400, name: 'Starter — Small Script' },
  starter_high: { amount: 500, name: 'Starter — Feature Pack' },
  main_low: { amount: 800, name: 'Mainstyle — Core System' },
  main_9: { amount: 900, name: 'Mainstyle — Command Pack' },
  main_10: { amount: 1000, name: 'Mainstyle — Shop System' },
  main_11: { amount: 1100, name: 'Mainstyle — Mechanic Pack' },
  main_high: { amount: 1200, name: 'Mainstyle — Full System' },
  premium_low: { amount: 1500, name: 'Premium — Core Build' },
  premium_16: { amount: 1600, name: 'Premium — Game Logic' },
  premium_17: { amount: 1700, name: 'Premium — Combat System' },
  premium_18: { amount: 1800, name: 'Premium — Plugin Suite' },
  premium_19: { amount: 1900, name: 'Premium — Advanced Feature' },
  premium_20: { amount: 2000, name: 'Premium — Full Feature' },
  premium_21: { amount: 2100, name: 'Premium — Client Build' },
  premium_22: { amount: 2200, name: 'Premium — Mod Rework' },
  premium_23: { amount: 2300, name: 'Premium — Large System' },
  premium_24: { amount: 2400, name: 'Premium — Full Suite' },
  premium_high: { amount: 2500, name: 'Premium — Everything Build' }
};

/* promo code -> percent off (persisted in promos.json) */
const PROMOS = { LAUNCH10: 10 };

const filePath = name => path.join(DATA_DIR, name);
function readJson(name, fallback) {
  try { return JSON.parse(fs.readFileSync(filePath(name), 'utf8')); }
  catch { return fallback; }
}
function writeJson(name, data) {
  try {
    fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2));
    return true;
  } catch (e) {
    console.error('[data] could not write ' + name + ':', e.message);
    return false;
  }
}
const savedPromos = readJson('promos.json', null);
if (savedPromos && typeof savedPromos === 'object') {
  Object.keys(PROMOS).forEach(k => delete PROMOS[k]);
  Object.assign(PROMOS, savedPromos);
}

/* ---- accounts ---- */
const USERS_FILE = 'users.json';
const SESSIONS_FILE = 'sessions.json';
const SESSION_MS = 1000 * 60 * 60 * 24 * 30;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}
function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(test, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function publicUser(u) { return { email: u.email, discord: u.discord, name: u.name || u.discord, avatar: u.avatar || '', createdAt: u.createdAt }; }
function tokenFrom(req) {
  const h = String(req.headers.authorization || '');
  if (h.startsWith('Bearer ')) return h.slice(7).trim();
  const cookie = String(req.headers.cookie || '');
  const match = cookie.split(';').map(v => v.trim()).find(v => v.startsWith('dc_session='));
  if (!match) return '';
  return decodeURIComponent(match.slice(match.indexOf('=') + 1));
}
function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' || /^https:/i.test(SITE_URL);
  res.setHeader('Set-Cookie', `dc_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MS / 1000}${secure ? '; Secure' : ''}`);
}
function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' || /^https:/i.test(SITE_URL);
  res.setHeader('Set-Cookie', `dc_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`);
}
function authUser(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const sessions = readJson(SESSIONS_FILE, {});
  const s = sessions[token];
  if (!s) return null;
  if (s.expires && Date.now() > s.expires) {
    delete sessions[token];
    writeJson(SESSIONS_FILE, sessions);
    return null;
  }
  const users = readJson(USERS_FILE, []);
  return users.find(u => u.email === s.email) || null;
}
function startSession(email) {
  const token = crypto.randomBytes(32).toString('hex');
  const sessions = readJson(SESSIONS_FILE, {});
  sessions[token] = { email, expires: Date.now() + SESSION_MS };
  writeJson(SESSIONS_FILE, sessions);
  return token;
}
function cleanupExpiredSessions() {
  const sessions = readJson(SESSIONS_FILE, {});
  let changed = false;
  for (const [token, session] of Object.entries(sessions)) {
    if (!session.expires || Date.now() > session.expires) {
      delete sessions[token];
      changed = true;
    }
  }
  if (changed) writeJson(SESSIONS_FILE, sessions);
}
cleanupExpiredSessions();
setInterval(cleanupExpiredSessions, 60 * 1000).unref();

const mailReady = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) &&
  !/your-app-password|youremail@/i.test(process.env.SMTP_USER + process.env.SMTP_PASS);
const mailer = mailReady ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
}) : null;

async function sendMail(subject, text) {
  if (!mailer) return false;
  try {
    await mailer.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.CONTACT_TO_EMAIL || 'Devcentral10@hotmail.com',
      subject,
      text
    });
    return true;
  } catch (e) {
    console.error('[mail] failed:', e.message);
    return false;
  }
}

function recordPaidCheckout(session) {
  const checkouts = readJson('checkouts.json', {});
  const orders = readJson('orders.json', []);
  const existing = orders.find(order => order.id === session.id);
  if (existing) {
    if (checkouts[session.id]) {
      delete checkouts[session.id];
      if (!writeJson('checkouts.json', checkouts)) throw new Error('Could not clear the completed checkout.');
    }
    return existing;
  }

  const pending = checkouts[session.id];
  const metadata = session.metadata || {};
  const email = String((pending && pending.email) || metadata.email || '').trim().toLowerCase();
  if (!email) throw new Error('Checkout session has no customer email.');

  const source = pending || {
    id: session.id,
    priceId: String(metadata.priceIds || '').split(',')[0] || '',
    name: String(metadata.items || 'Custom build').slice(0, 400),
    amount: Number(session.amount_total) || 0,
    subtotal: Number(session.amount_subtotal || session.amount_total) || 0,
    currency: String(session.currency || 'gbp').toLowerCase(),
    promo: metadata.promo ? { code: String(metadata.promo), percent: 0 } : null,
    discordUsername: String(metadata.discordUsername || ''),
    details: String(metadata.details || '').slice(0, 480),
    createdAt: session.created ? new Date(session.created * 1000).toISOString() : new Date().toISOString()
  };
  const order = {
    ...source,
    email,
    status: 'paid',
    receipt: 'DC-' + session.id.slice(-8).toUpperCase(),
    paidAt: new Date().toISOString(),
    paymentMethod: (session.payment_method_types || ['card'])[0]
  };

  orders.push(order);
  if (!writeJson('orders.json', orders)) throw new Error('Could not save the paid order.');
  delete checkouts[session.id];
  if (!writeJson('checkouts.json', checkouts)) throw new Error('Could not clear the completed checkout.');
  return order;
}

const app = express();
app.use(cors());
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  if (!stripe || !stripeWebhookReady) return res.status(503).send('Stripe webhook is not configured.');

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature') || '', stripeWebhookSecret);
  } catch (e) {
    console.warn('[stripe webhook] signature verification failed');
    return res.status(400).send('Invalid Stripe signature.');
  }

  try {
    const session = event.data.object;
    if (
      (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') &&
      session.payment_status === 'paid'
    ) {
      recordPaidCheckout(session);
    } else if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      const checkouts = readJson('checkouts.json', {});
      if (checkouts[session.id]) {
        delete checkouts[session.id];
        if (!writeJson('checkouts.json', checkouts)) throw new Error('Could not clear the expired checkout.');
      }
    }
  } catch (e) {
    console.error('[stripe webhook] processing failed:', e.message);
    return res.status(500).send('Could not process Stripe event.');
  }

  res.json({ received: true });
});
app.use(express.json({ limit: '250kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use(express.static(path.join(__dirname, 'dist')));

/* ---- accounts ---- */
app.post('/api/signup', (req, res) => {
  const b = req.body || {};
  const email = String(b.email || '').trim().toLowerCase();
  const discord = String(b.discord || '').trim();
  const password = String(b.password || '');
  const name = String(b.name || '').trim().slice(0, 40);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (discord.length < 2) return res.status(400).json({ error: 'Enter your Discord username.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (name && name.length < 2) return res.status(400).json({ error: 'Display name must be at least 2 characters.' });

  const users = readJson(USERS_FILE, []);
  if (users.some(u => u.email === email)) return res.status(409).json({ error: 'An account with that email already exists.' });
  if (users.some(u => u.discord.toLowerCase() === discord.toLowerCase())) return res.status(409).json({ error: 'That Discord username is already registered.' });

  const user = { email, discord, name: name || discord, password: hashPassword(password), createdAt: new Date().toISOString() };
  users.push(user);
  writeJson(USERS_FILE, users);
  const token = startSession(email);
  setSessionCookie(res, token);
  res.json({ token, user: publicUser(user) });
});

app.post('/api/login', (req, res) => {
  const b = req.body || {};
  const id = String(b.user || '').trim().toLowerCase();
  const password = String(b.password || '');
  if (!id || !password) return res.status(400).json({ error: 'Enter your email/Discord and password.' });

  const users = readJson(USERS_FILE, []);
  const user = users.find(u => u.email === id || u.discord.toLowerCase() === id);
  if (!user || !verifyPassword(password, user.password)) {
    return res.status(401).json({ error: 'Wrong email/Discord or password.' });
  }
  const token = startSession(user.email);
  setSessionCookie(res, token);
  res.json({ token, user: publicUser(user) });
});

app.post('/api/logout', (req, res) => {
  const token = tokenFrom(req);
  if (token) {
    const sessions = readJson(SESSIONS_FILE, {});
    delete sessions[token];
    writeJson(SESSIONS_FILE, sessions);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  const user = authUser(req);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  res.json({ user: publicUser(user) });
});

app.post('/api/profile', (req, res) => {
  const user = authUser(req);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  const b = req.body || {};
  const users = readJson(USERS_FILE, []);
  const idx = users.findIndex(u => u.email === user.email);
  if (idx === -1) return res.status(404).json({ error: 'Account not found.' });
  let changed = false;

  if (b.avatar !== undefined) {
    const avatar = String(b.avatar || '');
    if (avatar && !/^data:image\/(png|jpe?g|webp);base64,/i.test(avatar)) {
      return res.status(400).json({ error: 'Profile picture must be a PNG, JPG or WEBP image.' });
    }
    if (avatar.length > 900000) return res.status(400).json({ error: 'Image is too large — pick a smaller one.' });
    users[idx].avatar = avatar;
    changed = true;
  }

  if (b.name !== undefined) {
    const name = String(b.name || '').trim().slice(0, 40);
    if (name.length < 2) return res.status(400).json({ error: 'Display name must be at least 2 characters.' });
    users[idx].name = name;
    changed = true;
  }

  if (b.email !== undefined) {
    const email = String(b.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (email !== users[idx].email) {
      if (!verifyPassword(String(b.password || ''), users[idx].password)) {
        return res.status(400).json({ error: 'Enter your password to change your email.' });
      }
      if (users.some((u, i) => i !== idx && u.email === email)) {
        return res.status(409).json({ error: 'That email is already in use.' });
      }
      const oldEmail = users[idx].email;
      users[idx].email = email;
      const sessions = readJson(SESSIONS_FILE, {});
      Object.keys(sessions).forEach(k => { if (sessions[k].email === oldEmail) sessions[k].email = email; });
      writeJson(SESSIONS_FILE, sessions);
      changed = true;
    }
  }

  if (changed) writeJson(USERS_FILE, users);
  res.json({ user: publicUser(users[idx]) });
});

app.get('/api/orders', (req, res) => {
  const user = authUser(req);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  const orders = readJson('orders.json', []);
  const mine = orders.filter(o =>
    o.status === 'paid' &&
    (o.email === user.email ||
      (o.discordUsername && String(o.discordUsername).toLowerCase() === user.discord.toLowerCase()))
  );
  res.json({ orders: mine.slice(-40).reverse() });
});

app.post('/api/password', (req, res) => {
  const user = authUser(req);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  const b = req.body || {};
  const current = String(b.current || '');
  const next = String(b.next || '');
  if (!verifyPassword(current, user.password)) return res.status(400).json({ error: 'Current password is incorrect.' });
  if (next.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });

  const users = readJson(USERS_FILE, []);
  const idx = users.findIndex(u => u.email === user.email);
  if (idx === -1) return res.status(404).json({ error: 'Account not found.' });
  users[idx].password = hashPassword(next);
  writeJson(USERS_FILE, users);
  res.json({ ok: true });
});

/* ---- Stripe checkout ---- */
app.post('/api/create-checkout', async (req, res) => {
  try {
    const account = authUser(req);
    if (!account) return res.status(401).json({ error: 'Please log in to pay. Sign in or create an account first.' });

    if (!stripe) {
      return res.status(503).json({ error: 'Stripe is not configured yet. Add your keys to .env and restart the server.' });
    }
    const body = req.body || {};
    const discordUsername = account.discord;
    const promoCode = String(body.promoCode || '').trim().toUpperCase();
    let promo = null;
    if (promoCode && PROMOS[promoCode]) promo = { code: promoCode, percent: PROMOS[promoCode] };

    const input = Array.isArray(body.items) && body.items.length
      ? body.items
      : [{ priceId: body.priceId, details: body.details }];
    if (input.length > 25) return res.status(400).json({ error: 'Too many items in one order.' });

    const items = input.map(raw => {
      const priceId = String((raw && raw.priceId) || '');
      const item = PRICE_MAP[priceId];
      if (!item) return null;
      return {
        priceId,
        name: item.name,
        amount: item.amount,
        details: String((raw && raw.details) || '').trim().slice(0, 480)
      };
    });
    if (items.some(i => !i)) return res.status(400).json({ error: 'Unknown build selected — refresh the page and try again.' });
    if (items.some(i => i.details.length < 10)) return res.status(400).json({ error: 'Tell us what you need built — a sentence or two is required for every item.' });

    const subtotal = items.reduce((n, i) => n + i.amount, 0);
    const discount = promo ? Math.round(subtotal * promo.percent / 100) : 0;
    const total = Math.max(50, subtotal - discount);

    const discounts = [];
    if (promo && discount > 0) {
      const coupon = await stripe.coupons.create({
        amount_off: discount,
        currency: 'gbp',
        duration: 'once',
        name: promo.code
      });
      discounts.push({ coupon: coupon.id });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: items.map(i => ({
        quantity: 1,
        price_data: {
          currency: 'gbp',
          unit_amount: i.amount,
          product_data: { name: i.name, description: i.details || undefined }
        }
      })),
      discounts: discounts.length ? discounts : undefined,
      success_url: SITE_URL + '/checkout.html?success=1&session_id={CHECKOUT_SESSION_ID}',
      cancel_url: SITE_URL + '/checkout.html?cancelled=1',
      metadata: {
        email: account.email,
        discordUsername,
        promo: promo ? promo.code : '',
        priceIds: items.map(i => i.priceId).join(',').slice(0, 500),
        items: items.map(i => i.name).join(', ').slice(0, 400),
        details: items.map(i => i.details).filter(Boolean).join(' | ').slice(0, 400)
      }
    });

    const checkouts = readJson('checkouts.json', {});
    checkouts[session.id] = {
      id: session.id,
      priceId: items[0].priceId,
      name: items.length > 1 ? items[0].name + ' +' + (items.length - 1) + ' more' : items[0].name,
      items,
      amount: total,
      subtotal,
      currency: 'gbp',
      promo,
      email: account.email,
      discordUsername,
      details: items.map(i => i.details).filter(Boolean).join(' | '),
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    writeJson('checkouts.json', checkouts);

    res.json({ url: session.url });
  } catch (e) {
    console.error('[checkout]', e.message);
    res.status(500).json({ error: 'Could not start checkout. Try again, or pay with invites/boosts in Discord.' });
  }
});

/* called when Stripe redirects back — records the order only once payment is confirmed */
app.post('/api/checkout/confirm', async (req, res) => {
  try {
    if (!stripe) return res.status(503).json({ error: 'Stripe is not configured.' });
    const account = authUser(req);
    if (!account) return res.status(401).json({ error: 'Not signed in' });
    const sessionId = String((req.body && req.body.session_id) || '').trim();
    if (!sessionId.startsWith('cs_')) return res.status(400).json({ error: 'Missing checkout session.' });

    const orders = readJson('orders.json', []);
    const existing = orders.find(o => o.id === sessionId);
    if (existing) {
      if (String(existing.email || '').toLowerCase() !== account.email.toLowerCase()) {
        return res.status(403).json({ error: 'This receipt belongs to another account.' });
      }
      return res.json({ ok: true, order: existing, already: true });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!session) return res.status(404).json({ error: 'Checkout session not found.' });
    if (session.payment_status !== 'paid') {
      return res.json({ ok: false, status: session.payment_status });
    }

    const checkouts = readJson('checkouts.json', {});
    const pending = checkouts[sessionId];
    const allowed = [pending && pending.email, session.metadata && session.metadata.email]
      .filter(Boolean)
      .map(x => String(x).toLowerCase());
    if (!allowed.includes(account.email.toLowerCase())) return res.status(403).json({ error: 'This receipt belongs to another account.' });

    const order = recordPaidCheckout(session);
    if (!order) return res.status(404).json({ error: 'Receipt details not found.' });
    res.json({ ok: true, order });
  } catch (e) {
    console.error('[confirm]', e.message);
    res.status(500).json({ error: 'Could not confirm your payment. Contact support with your receipt.' });
  }
});

/* ---- promo validation ---- */
app.post('/api/promo', (req, res) => {
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  const percent = PROMOS[code];
  if (!percent) return res.status(400).json({ error: 'Invalid code.' });
  res.json({ ok: true, code, percent });
});

/* ---- contact ---- */
app.post('/api/contact', async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim();
  const message = String(b.message || '').trim();
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }
  const entry = {
    name,
    email,
    discord: String(b.discord || '').trim(),
    subject: String(b.subject || 'General enquiry').trim(),
    message,
    at: new Date().toISOString()
  };
  const messages = readJson('messages.json', []);
  messages.push(entry);
  writeJson('messages.json', messages);

  const sent = await sendMail(
    '[Dev Central] ' + entry.subject + ' — ' + name,
    'From: ' + name + ' <' + email + '>\nDiscord: ' + (entry.discord || 'n/a') + '\n\n' + message
  );
  res.json({ message: sent ? 'Message sent — we reply within 24h.' : 'Message saved. Email is not configured, but we will see it in the staff console.' });
});

/* ---- applications ---- */
app.post('/api/apply', async (req, res) => {
  const b = req.body || {};
  const discordUsername = String(b.discordUsername || b.username || '').trim();
  if (!discordUsername) return res.status(400).json({ error: 'Discord username is required.' });

  const entry = {
    role: String(b.role || 'developer').trim(),
    username: String(b.username || discordUsername).trim(),
    discordUsername,
    age: b.age || '',
    experience: b.experience || '',
    skills: b.skills || '',
    portfolio: b.portfolio || '',
    whyYou: b.whyYou || '',
    availability: b.availability || '',
    inDiscord: !!b.inDiscord,
    at: new Date().toISOString()
  };
  const applications = readJson('applications.json', []);
  applications.push(entry);
  writeJson('applications.json', applications);

  const hook = String(process.env.DISCORD_WEBHOOK_URL || '').trim();
  if (hook) {
    fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'New ' + entry.role + ' application: **' + discordUsername + '**' + (entry.skills ? '\nSkills: ' + entry.skills : '') })
    }).catch(() => {});
  }

  await sendMail(
    '[Dev Central] ' + entry.role + ' application — ' + discordUsername,
    JSON.stringify(entry, null, 2)
  );
  res.json({ message: 'Application received — keep an eye on Discord, we will reach out.' });
});

/* ---- giveaways ---- */
const GIVEAWAYS_FILE = 'giveaways.json';
const GIVEAWAY_HISTORY_FILE = 'giveaway-history.json';
const CLAIM_MS = 24 * 60 * 60 * 1000;

function giveawayList() { return readJson(GIVEAWAYS_FILE, []); }
function saveGiveaways(list) { writeJson(GIVEAWAYS_FILE, list); }
function giveawayHistoryList() { return readJson(GIVEAWAY_HISTORY_FILE, []); }
function saveGiveawayHistory(list) { writeJson(GIVEAWAY_HISTORY_FILE, list); }
function giveawayId() { return 'gv_' + crypto.randomBytes(4).toString('hex'); }
function claimReceipt() { return 'GA-' + crypto.randomBytes(4).toString('hex').toUpperCase(); }

function archiveGiveaway(g) {
  const list = giveawayList();
  const next = list.filter(x => x.id !== g.id);
  if (next.length !== list.length) saveGiveaways(next);
  const history = giveawayHistoryList().filter(x => x.id !== g.id);
  history.unshift(Object.assign({}, g, { archivedAt: new Date().toISOString() }));
  saveGiveawayHistory(history);
  return next;
}

function giveawayWinsFor(email) {
  const lower = String(email || '').toLowerCase();
  return giveawayHistoryList().filter(g =>
    (g.winner && String(g.winner.email).toLowerCase() === lower) ||
    (g.history || []).some(h => String(h.email).toLowerCase() === lower)
  ).length;
}

function eligibleFor(g) {
  const skip = new Set((g.pastWinners || []).map(x => String(x).toLowerCase()));
  if (g.winner) skip.add(String(g.winner.email).toLowerCase());
  return (g.entries || []).filter(e => !skip.has(String(e.email).toLowerCase()));
}

function retireWinner(g, reason) {
  if (!g.winner) return;
  const prev = g.winner;
  g.pastWinners = g.pastWinners || [];
  if (!g.pastWinners.map(x => String(x).toLowerCase()).includes(String(prev.email).toLowerCase())) {
    g.pastWinners.push(prev.email);
  }
  (g.history = g.history || []).push({
    email: prev.email,
    discord: prev.discord,
    name: prev.name,
    at: prev.at,
    claimDeadline: prev.claimDeadline,
    claimedAt: prev.claimedAt || null,
    receipt: prev.receipt,
    outcome: prev.claimedAt ? 'claimed' : (reason === 'manual' ? 'rerolled' : 'missed')
  });
  g.winner = null;
}

function drawWinner(g, reason) {
  const pool = eligibleFor(g);
  if (!pool.length) return false;
  if (g.winner) {
    retireWinner(g, reason);
    g.rerolls = (g.rerolls || 0) + 1;
  }
  const pick = pool[crypto.randomInt(pool.length)];
  const now = new Date();
  g.winner = {
    email: pick.email,
    discord: pick.discord,
    name: pick.name,
    at: now.toISOString(),
    claimDeadline: new Date(now.getTime() + CLAIM_MS).toISOString(),
    claimedAt: null,
    receipt: claimReceipt()
  };
  g.status = 'awaiting';
  g.drawnAt = g.winner.at;
  return true;
}

function settleGiveaways() {
  const list = giveawayList();
  let changed = false;
  const now = Date.now();
  list.forEach(g => {
    if (g.status === 'open' && g.deadline && now >= new Date(g.deadline).getTime()) {
      if (!drawWinner(g, 'deadline')) {
        g.status = 'closed';
        g.closedAt = new Date().toISOString();
      }
      changed = true;
    } else if (g.status === 'awaiting' && g.winner && now >= new Date(g.winner.claimDeadline).getTime()) {
      if (!drawWinner(g, 'timeout')) {
        retireWinner(g, 'timeout');
        g.status = 'closed';
        g.closedAt = new Date().toISOString();
      }
      changed = true;
    }
  });
  if (changed) saveGiveaways(list);
  return list;
}

function publicGiveaway(g, account) {
  const entries = g.entries || [];
  const mine = account ? entries.find(e => e.email === account.email) : null;
  return {
    id: g.id,
    title: g.title,
    prize: g.prize || '',
    description: g.description || '',
    deadline: g.deadline,
    status: g.status,
    createdAt: g.createdAt,
    drawnAt: g.drawnAt || null,
    rerolls: g.rerolls || 0,
    entries: entries.length,
    entered: !!mine,
    youWon: !!(account && g.winner && g.winner.email === account.email),
    winner: g.winner ? {
      claimed: !!g.winner.claimedAt,
      claimDeadline: g.winner.claimDeadline
    } : null
  };
}

app.get('/api/giveaways', (req, res) => {
  const account = authUser(req);
  const list = settleGiveaways();
  res.json({
    giveaways: list
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(g => publicGiveaway(g, account))
  });
});

app.post('/api/giveaways/enter', (req, res) => {
  const account = authUser(req);
  if (!account) return res.status(401).json({ error: 'Log in to enter this giveaway.' });
  const id = String((req.body && req.body.id) || '');
  const list = settleGiveaways();
  const g = list.find(x => x.id === id);
  if (!g) return res.status(404).json({ error: 'Giveaway not found.' });
  if (g.status !== 'open' || Date.now() >= new Date(g.deadline).getTime()) {
    return res.status(400).json({ error: 'This giveaway is closed.' });
  }
  g.entries = g.entries || [];
  if (g.entries.some(e => e.email === account.email)) {
    return res.json({ ok: true, already: true, entries: g.entries.length, entered: true });
  }
  g.entries.push({
    email: account.email,
    discord: account.discord,
    name: account.name || account.discord,
    at: new Date().toISOString()
  });
  saveGiveaways(list);
  res.json({ ok: true, entries: g.entries.length, entered: true });
});

app.get('/api/giveaways/mine', (req, res) => {
  const account = authUser(req);
  if (!account) return res.status(401).json({ error: 'Not signed in' });
  const list = settleGiveaways();
  const archived = giveawayHistoryList();
  const entering = [];
  const won = [];
  list.forEach(g => {
    if ((g.entries || []).some(e => e.email === account.email)) entering.push(publicGiveaway(g, account));
  });
  list.concat(archived).forEach(g => {
    if (g.winner && g.winner.email === account.email) {
      won.push({
        id: g.id, title: g.title, prize: g.prize || '',
        receipt: g.winner.receipt,
        wonAt: g.winner.at,
        claimDeadline: g.winner.claimDeadline,
        claimedAt: g.winner.claimedAt || null,
        outcome: g.winner.claimedAt ? 'claimed' : 'awaiting'
      });
    }
    (g.history || []).forEach(h => {
      if (h.email !== account.email) return;
      won.push({
        id: g.id, title: g.title, prize: g.prize || '',
        receipt: h.receipt, wonAt: h.at, claimDeadline: h.claimDeadline,
        claimedAt: h.claimedAt || null, outcome: h.outcome
      });
    });
  });
  res.json({ entering, won });
});

app.post('/api/giveaways/claim', (req, res) => {
  const account = authUser(req);
  if (!account) return res.status(401).json({ error: 'Not signed in' });
  const id = String((req.body && req.body.id) || '');
  const list = settleGiveaways();
  const g = list.find(x => x.id === id);
  if (!g || !g.winner) return res.status(404).json({ error: 'Giveaway not found.' });
  if (g.winner.email !== account.email) return res.status(403).json({ error: 'This win belongs to another account.' });
  if (g.winner.claimedAt) return res.json({ ok: true, already: true });
  if (Date.now() > new Date(g.winner.claimDeadline).getTime()) {
    return res.status(400).json({ error: 'The 24 hour claim window has passed.' });
  }
  g.winner.claimedAt = new Date().toISOString();
  g.status = 'claimed';
  archiveGiveaway(g);
  res.json({ ok: true });
});

/* ---- staff console ---- */
function staffAuthed(req) {
  const expected = String(process.env.STAFF_PW || '').trim();
  if (!expected) return false;
  const given = String(req.get('x-staff-pw') || req.query.pw || (req.body && req.body.pw) || '');
  if (given.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
function staffGate(req, res) {
  if (staffAuthed(req)) return true;
  res.status(401).json({ error: 'Access denied — wrong password.' });
  return false;
}
function promoList() { return Object.entries(PROMOS).map(([code, percent]) => ({ code, percent })); }

app.get('/api/staff', (req, res) => {
  if (!staffGate(req, res)) return;
  const messages = readJson('messages.json', []);
  const applications = readJson('applications.json', []);
  const orders = readJson('orders.json', []);
  const users = readJson(USERS_FILE, []);
  const giveaways = settleGiveaways();
  const mine = u => orders.filter(o =>
    o.email === u.email ||
    (o.discordUsername && String(o.discordUsername).toLowerCase() === u.discord.toLowerCase())
  );
  res.json({
    counts: {
      users: users.length,
      orders: orders.filter(order => order.status === 'paid').length,
      messages: messages.length,
      applications: applications.length,
      giveaways: giveaways.length
    },
    promos: promoList(),
    users: users.map(u => {
      const list = mine(u);
      return {
        email: u.email,
        discord: u.discord,
        name: u.name || u.discord,
        avatar: u.avatar || '',
        createdAt: u.createdAt,
        orders: list.length,
        spent: list.reduce((n, o) => n + (o.amount || 0), 0),
        giveawayWins: giveawayWinsFor(u.email)
      };
    }),
    orders: orders.slice().sort((a, b) => new Date(b.paidAt || b.createdAt) - new Date(a.paidAt || a.createdAt)),
    giveaways: giveaways.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    messages: messages.slice(-40).reverse(),
    applications: applications.slice(-40).reverse()
  });
});

app.post('/api/staff/promos', (req, res) => {
  if (!staffGate(req, res)) return;
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  const percent = Math.round(Number(req.body && req.body.percent));
  if (!/^[A-Z0-9_-]{2,24}$/.test(code)) return res.status(400).json({ error: 'Code must be 2–24 letters, numbers, - or _.' });
  if (!Number.isFinite(percent) || percent < 1 || percent > 100) return res.status(400).json({ error: 'Percent must be between 1 and 100.' });
  PROMOS[code] = percent;
  writeJson('promos.json', PROMOS);
  res.json({ ok: true, promos: promoList() });
});

app.post('/api/staff/promos/delete', (req, res) => {
  if (!staffGate(req, res)) return;
  const code = String((req.body && req.body.code) || '').trim().toUpperCase();
  if (!PROMOS[code]) return res.status(404).json({ error: 'That code does not exist.' });
  delete PROMOS[code];
  writeJson('promos.json', PROMOS);
  res.json({ ok: true, promos: promoList() });
});

app.post('/api/staff/orders/clear', (req, res) => {
  if (!staffGate(req, res)) return;
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  const users = readJson(USERS_FILE, []);
  const u = users.find(x => x.email === email);
  if (!u) return res.status(404).json({ error: 'User not found.' });
  const match = o => o.email === u.email || (o.discordUsername && String(o.discordUsername).toLowerCase() === u.discord.toLowerCase());
  const orders = readJson('orders.json', []);
  const remaining = orders.filter(o => !match(o));
  writeJson('orders.json', remaining);
  const checkouts = readJson('checkouts.json', {});
  Object.keys(checkouts).forEach(k => { if (match(checkouts[k])) delete checkouts[k]; });
  writeJson('checkouts.json', checkouts);
  res.json({ ok: true, removed: orders.length - remaining.length });
});

/* ---- staff giveaways ---- */
app.post('/api/staff/giveaways', (req, res) => {
  if (!staffGate(req, res)) return;
  const b = req.body || {};
  const title = String(b.title || '').trim().slice(0, 80);
  const prize = String(b.prize || '').trim().slice(0, 80);
  const description = String(b.description || '').trim().slice(0, 600);
  const when = b.deadline ? new Date(b.deadline) : null;
  if (title.length < 3) return res.status(400).json({ error: 'Giveaway title is required.' });
  if (!when || isNaN(when.getTime())) return res.status(400).json({ error: 'Set a valid deadline.' });

  const list = giveawayList();
  const id = String(b.id || '');
  const g = id ? list.find(x => x.id === id) : null;
  if (id && !g) return res.status(404).json({ error: 'Giveaway not found.' });

  if (g) {
    if (g.status !== 'open') return res.status(400).json({ error: 'Only open giveaways can be edited.' });
    g.title = title;
    g.prize = prize;
    g.description = description;
    g.deadline = when.toISOString();
    g.updatedAt = new Date().toISOString();
  } else {
    if (when.getTime() <= Date.now()) return res.status(400).json({ error: 'Deadline must be in the future.' });
    list.push({
      id: giveawayId(),
      title,
      prize,
      description,
      deadline: when.toISOString(),
      status: 'open',
      createdAt: new Date().toISOString(),
      entries: [],
      winner: null,
      history: [],
      pastWinners: [],
      rerolls: 0
    });
  }
  saveGiveaways(list);
  res.json({ ok: true, giveaways: list });
});

app.post('/api/staff/giveaways/delete', (req, res) => {
  if (!staffGate(req, res)) return;
  const id = String((req.body && req.body.id) || '');
  const list = giveawayList();
  const next = list.filter(g => g.id !== id);
  if (next.length === list.length) return res.status(404).json({ error: 'Giveaway not found.' });
  saveGiveaways(next);
  res.json({ ok: true, giveaways: next });
});

app.post('/api/staff/giveaways/draw', (req, res) => {
  if (!staffGate(req, res)) return;
  const id = String((req.body && req.body.id) || '');
  const list = giveawayList();
  const g = list.find(x => x.id === id);
  if (!g) return res.status(404).json({ error: 'Giveaway not found.' });
  if (g.status === 'open') {
    if (!(g.entries || []).length) return res.status(400).json({ error: 'Nobody has entered yet.' });
    g.deadline = new Date().toISOString();
    drawWinner(g, 'manual');
  } else if (g.status === 'awaiting') {
    if (!drawWinner(g, 'manual')) {
      saveGiveaways(list);
      return res.status(400).json({ error: 'No other entrants left to reroll to.' });
    }
  } else if (g.status === 'claimed') {
    return res.status(400).json({ error: 'This winner has already claimed the prize.' });
  } else {
    return res.status(400).json({ error: 'This giveaway is already closed.' });
  }
  saveGiveaways(list);
  res.json({ ok: true, giveaways: list });
});

app.post('/api/staff/giveaways/claim', (req, res) => {
  if (!staffGate(req, res)) return;
  const id = String((req.body && req.body.id) || '');
  const list = giveawayList();
  const g = list.find(x => x.id === id);
  if (!g) return res.status(404).json({ error: 'Giveaway not found.' });
  if (!g.winner) return res.status(400).json({ error: 'No winner has been drawn yet.' });
  if (!g.winner.claimedAt) g.winner.claimedAt = new Date().toISOString();
  g.status = 'claimed';
  const next = archiveGiveaway(g);
  res.json({ ok: true, giveaways: next });
});

app.post('/api/staff/giveaways/clear-history', (req, res) => {
  if (!staffGate(req, res)) return;
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  if (!email) return res.status(400).json({ error: 'User email required.' });
  const matches = value => String(value || '').toLowerCase() === email;
  let cleared = 0;

  const archived = giveawayHistoryList();
  const nextArchived = [];
  archived.forEach(g => {
    if (g.winner && matches(g.winner.email)) { g.winner = null; cleared++; }
    const before = (g.history || []).length;
    g.history = (g.history || []).filter(h => !matches(h.email));
    cleared += before - g.history.length;
    if (g.winner || g.history.length) nextArchived.push(g);
  });
  saveGiveawayHistory(nextArchived);

  const list = giveawayList();
  let changed = false;
  list.forEach(g => {
    const before = (g.history || []).length;
    if (!before) return;
    g.history = g.history.filter(h => !matches(h.email));
    const removed = before - g.history.length;
    if (removed) { cleared += removed; changed = true; }
  });
  if (changed) saveGiveaways(list);

  res.json({ ok: true, cleared });
});

settleGiveaways();
setInterval(() => {
  try { settleGiveaways(); } catch (e) { console.error('[giveaways]', e.message); }
}, 60 * 1000).unref();

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(PORT, () => {
  console.log('Dev Central backend: http://localhost:' + PORT);
  console.log('Stripe: ' + (stripeReady ? 'configured' : 'NOT configured — add STRIPE_SECRET_KEY to .env'));
  console.log('Email:  ' + (mailReady ? 'configured' : 'NOT configured — contact messages will still save'));
});
