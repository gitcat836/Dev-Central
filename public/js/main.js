/* Dev Central — site logic */
const SITE = {
  discord: 'https://discord.gg/REPLACE_ME', // <- your invite
  youtube: '#', x: '#', roblox: '#'         // <- your socials
};
document.querySelectorAll('.discordLink').forEach(a => { if (a.getAttribute('href') === '#') a.href = SITE.discord; });
const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

/* essential storage notice */
try {
  if (!localStorage.getItem('dc_cookie_notice')) {
    const banner = document.createElement('aside');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie notice');
    banner.innerHTML =
      '<div class="cookie-copy">' +
        '<span class="cookie-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 13.2A8.5 8.5 0 1 1 10.8 3.8a3.1 3.1 0 0 0 3.1 3.1 3.1 3.1 0 0 0 3.1 3.1 3.1 3.1 0 0 0 3.2 3.2Z"/><path d="M8.2 9.2h.01M7.4 14.1h.01M12 17h.01"/></svg></span>' +
        '<div class="cookie-text"><span class="cookie-kicker">A quick note about storage</span><b>Essential cookies only</b><p>We use an HttpOnly session cookie and local storage for sign-in and your cart. We do not use advertising or analytics cookies.</p></div>' +
      '</div>' +
      '<div class="cookie-actions"><a href="privacy.html">Privacy policy</a><button type="button" id="cookieAccept">Got it</button></div>';
    document.body.appendChild(banner);
    document.getElementById('cookieAccept').addEventListener('click', () => {
      localStorage.setItem('dc_cookie_notice', 'essential');
      banner.remove();
    });
  }
} catch {}

/* reveal on scroll */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.rv').forEach(el => io.observe(el));

/* language strip: always duplicate for a seamless loop */
const stripTrack = document.getElementById('stripTrack');
if (stripTrack) stripTrack.innerHTML += stripTrack.innerHTML;

/* ===== accounts ===== */
const TOKEN_KEY = 'dc_token';
let currentUser = null;
function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } }
function setToken(t) { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch {} }
function authHeaders(extra) {
  const token = getToken();
  return Object.assign(token ? { Authorization: 'Bearer ' + token } : {}, extra || {});
}
function saveSession(j) { if (j && j.user) currentUser = j.user; }
async function loadMe() {
  try {
    const r = await fetch('/api/me', { headers: authHeaders(), credentials: 'same-origin' });
    if (!r.ok) { setToken(''); currentUser = null; return null; }
    const j = await r.json(); currentUser = j.user; return currentUser;
  } catch { return null; }
}
async function logOut() {
  try { await fetch('/api/logout', { method: 'POST', headers: authHeaders() }); } catch {}
  setToken(''); currentUser = null;
}
function signedInUI() {
  document.querySelectorAll('.foot a[href="login.html"]').forEach(a => { a.textContent = 'Account'; a.href = 'account.html'; });
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ===== nav account control ===== */
const ICON = {
  user: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z"/></svg>',
  caret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5-9 4.5z"/><path d="M3 7.5V16l9 4.5 9-4.5V7.5"/><path d="M12 12v8.5"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.52.57.9 1.11 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h2.2l2.6 12.3A2 2 0 0 0 8.76 17h9.9a2 2 0 0 0 1.96-1.6L22 7H5.4"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7Z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
  discord: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.6 1.25a18.3 18.3 0 0 0-5.49 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.7 19.7 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.05 19.9 19.9 0 0 0 6 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.29 1.23-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01c.12.1.25.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.64-1.87.89a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.22 1.99a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.05c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42s.95-2.42 2.16-2.42 2.18 1.09 2.16 2.42c0 1.34-.95 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42s.95-2.42 2.15-2.42 2.18 1.09 2.16 2.42c0 1.34-.95 2.42-2.16 2.42z"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>'
};
let navAcc = null;
document.addEventListener('click', e => { if (navAcc && !navAcc.contains(e.target)) navAcc.classList.remove('open'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && navAcc) navAcc.classList.remove('open'); });

function avatarHTML(u) {
  return u && u.avatar ? '<img src="' + esc(u.avatar) + '" alt="">' : ICON.user;
}
function renderNav(user) {
  const links = document.querySelector('.links');
  if (!links) return;
  links.querySelectorAll('.login-link, .nav-acc').forEach(n => n.remove());
  navAcc = null;
  if (!user) {
    const a = document.createElement('a');
    a.className = 'nav-acc login-link';
    a.href = 'login.html';
    a.textContent = 'Login / Sign up';
    links.appendChild(a);
    dispatchEvent(new Event('nav:update'));
    return;
  }
  const invite = (document.querySelector('.nav-join') || {}).href || SITE.discord;
  const acc = document.createElement('div');
  acc.className = 'nav-acc nav-acc-in';
  acc.innerHTML =
    '<button class="nav-avatar" type="button" aria-haspopup="true" aria-expanded="false">' +
    '<span class="nav-av">' + avatarHTML(user) + '<span class="nav-av-badge" data-cart-badge style="display:none">0</span></span>' +
    '<span class="nav-av-name">' + esc(user.name || user.discord) + '</span>' +
    ICON.caret + '</button>' +
    '<div class="nav-menu" role="menu">' +
    '<div class="nav-menu-head"><span class="nav-menu-av">' + avatarHTML(user) + '</span><div><b>' + esc(user.name || user.discord) + '</b><small>@' + esc(user.discord) + ' · ' + esc(user.email) + '</small></div></div>' +
    '<a href="account.html" role="menuitem">' + ICON.user + 'Account</a>' +
    '<a href="orders.html" role="menuitem">' + ICON.orders + 'Orders</a>' +
    '<a href="my-giveaways.html" role="menuitem">' + ICON.gift + 'Giveaways</a>' +
    '<a href="cart.html" role="menuitem">' + ICON.cart + 'Cart<span class="nav-cart-badge" data-cart-badge>0</span></a>' +
    '<a href="settings.html" role="menuitem">' + ICON.settings + 'Settings</a>' +
    '<a href="' + esc(invite) + '" target="_blank" rel="noopener" role="menuitem">' + ICON.discord + 'Join Discord</a>' +
    '<button type="button" class="nav-logout" role="menuitem">' + ICON.logout + 'Log out</button>' +
    '</div>';
  links.appendChild(acc);
  navAcc = acc;
  updateCartBadge();
  const btn = acc.querySelector('.nav-avatar');
  if (location.hash === '#menu') { acc.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const open = acc.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  acc.querySelector('.nav-logout').addEventListener('click', async () => { await logOut(); location.href = 'login.html'; });
  dispatchEvent(new Event('nav:update'));
}
loadMe().then(u => { renderNav(u); if (u) signedInUI(); });

/* ===== cart ===== */
const CART_KEY = 'dc_cart';
function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } }
function cartCount() { return getCart().reduce((n, x) => n + (x.qty || 1), 0); }
function cartSubtotal() { return getCart().reduce((n, x) => n + x.amount * (x.qty || 1), 0); }
function money(p) { return '£' + (p / 100).toFixed(2); }
function saveCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch {} updateCartBadge(); }
function addToCart(item) {
  const c = getCart();
  const key = item.priceId + '|' + (item.details || '');
  const found = c.find(x => x.key === key);
  if (found) found.qty = Math.min(25, (found.qty || 1) + 1);
  else c.push({ priceId: item.priceId, name: item.name, amount: item.amount, details: item.details || '', key, qty: 1 });
  saveCart(c);
}
function removeCartItem(key) { saveCart(getCart().filter(x => x.key !== key)); }
function setCartQty(key, qty) {
  const c = getCart(); const it = c.find(x => x.key === key); if (!it) return;
  it.qty = Math.max(1, Math.min(25, qty | 0)); saveCart(c);
}
function clearCart() { try { localStorage.removeItem(CART_KEY); } catch {} updateCartBadge(); }
function updateCartBadge() {
  const n = cartCount();
  document.querySelectorAll('[data-cart-badge]').forEach(b => { b.textContent = n; b.style.display = n ? 'grid' : 'none'; });
}

/* toast + fly-to-cart */
function toast(msg, actionText, actionHref) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = '<span>' + esc(msg) + '</span>' + (actionText ? '<a href="' + esc(actionHref || '#') + '">' + esc(actionText) + '</a>' : '');
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 350); }, 2800);
}
function flyToCart(fromEl) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = document.querySelector('.nav-avatar') || document.querySelector('.nav-acc') || document.querySelector('.nav-in');
  if (!target || !fromEl) return;
  const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dot = document.createElement('span');
  dot.className = 'fly-dot';
  dot.textContent = '$';
  dot.style.left = (a.left + a.width / 2) + 'px';
  dot.style.top = (a.top + a.height / 2) + 'px';
  document.body.appendChild(dot);
  const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
  const dy = (b.top + b.height / 2) - (a.top + a.height / 2);
  dot.animate([
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
    { transform: 'translate(calc(-50% + ' + (dx * .5) + 'px), calc(-50% + ' + (dy * .5 - 90) + 'px)) scale(1.5)', offset: .55 },
    { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.2)', opacity: .15 }
  ], { duration: 740, easing: 'cubic-bezier(.5,-0.35,.4,1)' }).onfinish = () => dot.remove();
  target.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-4px) scale(1.1)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' });
}

/* ===== account page ===== */
(function () {
  const body = document.getElementById('accBody');
  if (!body) return;
  const none = document.getElementById('accNone');
  const setText = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  updateCartBadge();
  loadMe().then(u => {
    if (!u) { body.style.display = 'none'; if (none) none.style.display = 'block'; return; }
    body.style.display = 'block'; if (none) none.style.display = 'none';
    setText('accName', u.name || u.discord);
    setText('accDiscord', '@' + u.discord);
    setText('accEmail', u.email);
    setText('accSince', new Date(u.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }));
    const av = document.getElementById('accAvatar'); if (av) av.innerHTML = avatarHTML(u);
  });
})();

/* ===== orders page ===== */
(function () {
  const body = document.getElementById('ordBody');
  if (!body) return;
  const none = document.getElementById('ordNone');
  loadMe().then(u => {
    if (!u) { body.style.display = 'none'; if (none) none.style.display = 'block'; return; }
    body.style.display = 'block'; if (none) none.style.display = 'none';
    const av = document.getElementById('ordAvatar'); if (av) av.innerHTML = avatarHTML(u);
    load();
  });

  async function load() {
    const box = document.getElementById('accOrderList');
    if (!box) return;
    box.innerHTML = '<p style="color:var(--mut)">Loading…</p>';
    try {
      const r = await fetch('/api/orders', { headers: authHeaders() });
      const j = await r.json();
      const list = j.orders || [];
      if (!list.length) {
        box.innerHTML = '<div class="empty-state"><p style="color:var(--mut);margin-bottom:16px">You haven\'t purchased anything yet.</p><a href="checkout.html" class="btn btn-gold">Start a build</a></div>';
        return;
      }
      box.innerHTML = list.map(o => {
        const items = (o.items && o.items.length) ? o.items : [{ name: o.name, amount: o.amount, details: o.details }];
        const receipt = o.receipt || ('DC-' + String(o.id).slice(-8).toUpperCase());
        return '<div class="order-card">' +
          '<div class="order-card-top"><b>' + esc(o.name) + '</b><span class="order-status ' + esc(o.status) + '">' + esc(o.status) + '</span></div>' +
          '<div class="order-items">' + items.map(it =>
            '<div class="order-item"><span>' + esc(it.name) + '</span><span>' + money(it.amount) + '</span></div>' +
            (it.details ? '<div class="order-item-d">' + esc(it.details) + '</div>' : '')
          ).join('') + '</div>' +
          '<div class="order-card-foot"><small>' + esc(receipt) + ' · ' + new Date(o.paidAt || o.createdAt).toLocaleDateString() + (o.promo ? ' · ' + esc(o.promo.code) + ' −' + o.promo.percent + '%' : '') + '</small><b class="order-amt">' + money(o.amount) + '</b></div>' +
          '<div class="order-card-actions"><a href="receipt.html?id=' + encodeURIComponent(o.id) + '">View receipt →</a></div>' +
          '</div>';
      }).join('');
    } catch { box.innerHTML = '<p style="color:#ff9b9b">Could not load orders — backend offline.</p>'; }
  }
})();

/* ===== settings page ===== */
(function () {
  const body = document.getElementById('setBody');
  if (!body) return;
  const none = document.getElementById('setNone');
  let pendingAvatar = null;
  loadMe().then(u => {
    if (!u) { body.style.display = 'none'; if (none) none.style.display = 'block'; return; }
    body.style.display = 'block'; if (none) none.style.display = 'none';
    const prev = document.getElementById('avatarPreview'); if (prev) prev.innerHTML = avatarHTML(u);
    const nm = document.getElementById('setName'); if (nm) nm.value = u.name || u.discord;
    const em = document.getElementById('setEmail'); if (em) em.value = u.email;
    const dn = document.getElementById('setDiscord'); if (dn) dn.textContent = '@' + u.discord;
  });

  const lo = document.getElementById('accLogout');
  if (lo) lo.addEventListener('click', async () => { await logOut(); location.href = 'login.html'; });

  const input = document.getElementById('avatarInput');
  const saveAv = document.getElementById('avatarSave');
  if (input) input.addEventListener('change', () => {
    const f = input.files && input.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const size = 256, c = document.createElement('canvas'); c.width = c.height = size;
      const ctx = c.getContext('2d');
      const s = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      pendingAvatar = c.toDataURL('image/jpeg', 0.85);
      const prev = document.getElementById('avatarPreview'); if (prev) prev.innerHTML = '<img src="' + pendingAvatar + '" alt="">';
      if (saveAv) saveAv.disabled = false;
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); show('avatarAlert', false, 'That file could not be read as an image.'); };
    img.src = url;
  });
  if (saveAv) saveAv.addEventListener('click', async () => {
    if (!pendingAvatar) return show('avatarAlert', false, 'Choose an image first.');
    saveAv.disabled = true;
    try {
      const r = await fetch('/api/profile', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ avatar: pendingAvatar }) });
      const j = await r.json();
      if (r.ok) { refreshNav(j.user); const p = document.getElementById('avatarPreview'); if (p) p.innerHTML = avatarHTML(j.user); show('avatarAlert', true, 'Profile picture updated.'); }
      else show('avatarAlert', false, j.error || 'Could not save picture.');
    } catch { show('avatarAlert', false, 'Backend offline.'); }
    saveAv.disabled = false;
  });
  const clearAv = document.getElementById('avatarClear');
  if (clearAv) clearAv.addEventListener('click', async () => {
    try {
      const r = await fetch('/api/profile', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ avatar: '' }) });
      const j = await r.json();
      if (r.ok) { pendingAvatar = null; refreshNav(j.user); const p = document.getElementById('avatarPreview'); if (p) p.innerHTML = avatarHTML(j.user); show('avatarAlert', true, 'Profile picture removed.'); }
      else show('avatarAlert', false, j.error || 'Could not remove picture.');
    } catch { show('avatarAlert', false, 'Backend offline.'); }
  });

  const nf = document.getElementById('nameForm');
  if (nf) nf.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const r = await fetch('/api/profile', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ name: v('setName') }) });
      const j = await r.json();
      if (r.ok) { refreshNav(j.user); show('nameAlert', true, 'Display name updated.'); }
      else show('nameAlert', false, j.error || 'Could not update display name.');
    } catch { show('nameAlert', false, 'Backend offline.'); }
  });

  const ef = document.getElementById('emailForm');
  if (ef) ef.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const r = await fetch('/api/profile', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ email: v('setEmail'), password: v('setEmailPass') }) });
      const j = await r.json();
      if (r.ok) { refreshNav(j.user); const em = document.getElementById('setEmail'); if (em) em.value = j.user.email; v('setEmailPass'); ef.reset(); const em2 = document.getElementById('setEmail'); if (em2) em2.value = j.user.email; show('emailAlert', true, 'Email updated.'); }
      else show('emailAlert', false, j.error || 'Could not update email.');
    } catch { show('emailAlert', false, 'Backend offline.'); }
  });

  const pw = document.getElementById('pwForm');
  if (pw) pw.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const r = await fetch('/api/password', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ current: v('pwCurrent'), next: v('pwNext') }) });
      const j = await r.json();
      show('pwAlert', r.ok, r.ok ? 'Password updated.' : (j.error || 'Could not update password.'));
      if (r.ok) pw.reset();
    } catch { show('pwAlert', false, 'Backend offline.'); }
  });
})();

function refreshNav(u) { renderNav(u); if (u) signedInUI(); }

/* ===== cart page ===== */
(function () {
  const list = document.getElementById('cartList');
  if (!list) return;
  function render() {
    const c = getCart();
    const empty = document.getElementById('cartEmpty');
    const wrap = document.getElementById('cartWrap');
    if (!c.length) { if (empty) empty.style.display = 'block'; if (wrap) wrap.style.display = 'none'; return; }
    if (empty) empty.style.display = 'none'; if (wrap) wrap.style.display = 'block';
    list.innerHTML = c.map(x =>
      '<div class="cart-row">' +
      '<div class="cart-info"><b>' + esc(x.name) + '</b>' + (x.details ? '<small>' + esc(x.details) + '</small>' : '') + '</div>' +
      '<div class="cart-qty"><button type="button" data-dec="' + esc(x.key) + '" aria-label="Decrease">−</button><span>' + (x.qty || 1) + '</span><button type="button" data-inc="' + esc(x.key) + '" aria-label="Increase">+</button></div>' +
      '<div class="cart-price">' + money(x.amount * (x.qty || 1)) + '</div>' +
      '<button type="button" class="cart-remove" data-del="' + esc(x.key) + '" aria-label="Remove">' + ICON.trash + '</button>' +
      '</div>'
    ).join('');
    const st = document.getElementById('cartSubtotal'); if (st) st.textContent = money(cartSubtotal());
    const cc = document.getElementById('cartCount'); if (cc) cc.textContent = cartCount();
  }
  list.addEventListener('click', e => {
    const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'), del = e.target.closest('[data-del]');
    if (inc) { const it = getCart().find(x => x.key === inc.dataset.inc); if (it) setCartQty(it.key, (it.qty || 1) + 1); render(); }
    else if (dec) { const it = getCart().find(x => x.key === dec.dataset.dec); if (it) { if ((it.qty || 1) <= 1) removeCartItem(it.key); else setCartQty(it.key, it.qty - 1); } render(); }
    else if (del) { removeCartItem(del.dataset.del); render(); }
  });
  updateCartBadge();
  render();
})();

/* ===== checkout page ===== */
(function () {
  const body = document.getElementById('coBody');
  if (!body) return;
  const none = document.getElementById('coNone');
  updateCartBadge();
  loadMe().then(u => {
    if (!u) { body.style.display = 'none'; if (none) none.style.display = 'block'; return; }
    body.style.display = 'block'; if (none) none.style.display = 'none';
    const d = document.getElementById('payDiscord'); if (d && !d.value) d.value = u.discord;
    renderCart();
    const plan = new URLSearchParams(location.search).get('plan');
    const sel = document.getElementById('payPlan');
    if (plan && sel) { sel.value = plan; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });

  function renderCart() {
    const box = document.getElementById('coCart');
    if (!box) return;
    const c = getCart();
    if (!c.length) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    const cl = document.getElementById('coCartList');
    if (cl) cl.innerHTML = c.map(x => '<div class="co-item"><span>' + esc(x.name) + (x.qty > 1 ? ' ×' + x.qty : '') + '</span><b>' + money(x.amount * (x.qty || 1)) + '</b></div>').join('');
    const tot = document.getElementById('coCartTotal'); if (tot) tot.textContent = money(cartSubtotal());
  }

  const addBtn = document.getElementById('addCartBtn');
  if (addBtn) addBtn.addEventListener('click', () => {
    const sel = document.getElementById('payPlan'); if (!sel) return;
    const details = v('payDetails');
    if (details.length < 10) return show(alertEl(), false, 'Tell us what you need built — a sentence or two is required.');
    const opt = sel.options[sel.selectedIndex];
    const m = opt && /£\s*(\d+(?:\.\d+)?)/.exec(opt.textContent || '');
    const amount = m ? Math.round(parseFloat(m[1]) * 100) : 0;
    const name = opt ? opt.textContent.replace(/\s*·\s*£.*$/, '').trim() : sel.value;
    addToCart({ priceId: sel.value, name, amount, details });
    addBtn.classList.remove('pulse'); void addBtn.offsetWidth; addBtn.classList.add('pulse');
    flyToCart(addBtn);
    renderCart();
    toast('Added to cart', 'View cart →', 'cart.html');
  });

  const payCartBtn = document.getElementById('payCartBtn');
  if (payCartBtn) payCartBtn.addEventListener('click', () => payCart());

  const payBtn = document.getElementById('payBtn');
  if (payBtn) payBtn.addEventListener('click', () => payStripe('payPlan', 'payDiscord', 'payDetails'));
})();

/* ===== receipt page ===== */
(function () {
  const body = document.getElementById('rcptBody');
  if (!body) return;
  const none = document.getElementById('rcptNone');
  const id = new URLSearchParams(location.search).get('id') || '';
  const set = (i, t) => { const e = document.getElementById(i); if (e) e.textContent = t; };
  const printBtn = document.getElementById('rcptPrint');
  if (printBtn) printBtn.addEventListener('click', () => window.print());
  loadMe().then(u => {
    if (!u) { body.style.display = 'none'; if (none) none.style.display = 'block'; return; }
    body.style.display = 'block'; if (none) none.style.display = 'none';
    load(u);
  });
  async function load(u) {
    try {
      const r = await fetch('/api/orders', { headers: authHeaders() });
      const j = await r.json();
      const o = (j.orders || []).find(x => x.id === id);
      if (!o) {
        body.innerHTML = '<div class="box" style="text-align:center"><h3>Receipt not found.</h3><p style="color:var(--mut);margin:10px 0 18px">It may belong to another account, or the payment has not been confirmed yet.</p><a href="orders.html" class="btn btn-gold">Back to orders</a></div>';
        return;
      }
      const items = (o.items && o.items.length) ? o.items : [{ name: o.name, amount: o.amount, details: o.details }];
      set('rcptNo', o.receipt || ('DC-' + String(o.id).slice(-8).toUpperCase()));
      set('rcptDate', new Date(o.paidAt || o.createdAt).toLocaleString());
      set('rcptName', u.name || u.discord);
      set('rcptEmail', u.email);
      set('rcptDiscord', '@' + u.discord);
      set('rcptStatus', o.status);
      set('rcptMethod', (o.paymentMethod || 'card') + ' · Stripe');
      const box = document.getElementById('rcptItems');
      if (box) box.innerHTML = items.map(it =>
        '<div class="receipt-item"><div><span>' + esc(it.name) + '</span>' + (it.details ? '<small class="receipt-brief"><b>Build brief:</b> ' + esc(it.details) + '</small>' : '') + '</div><b>' + money(it.amount) + '</b></div>'
      ).join('');
      const sub = (o.subtotal != null ? o.subtotal : o.amount);
      set('rcptSubtotal', money(sub));
      const disc = sub - o.amount;
      const row = document.getElementById('rcptDiscountRow');
      if (disc > 0) { if (row) row.style.display = 'flex'; set('rcptDiscount', '−' + money(disc) + (o.promo ? ' (' + o.promo.code + ')' : '')); }
      else if (row) row.style.display = 'none';
      set('rcptTotal', money(o.amount));
    } catch { body.innerHTML = '<div class="box" style="text-align:center"><p style="color:#ff9b9b">Could not load receipt — backend offline.</p></div>'; }
  }
})();

/* hero typed line */
(function () {
  const el = document.getElementById('heroTyped');
  if (!el) return;
  const phrases = ["let's talk", "let's code", "let's build", "let's ship"];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = phrases[0]; return; }
  let pi = 0, ci = 0, deleting = false;
  const tick = () => {
    const phrase = phrases[pi];
    if (!deleting) {
      el.textContent = phrase.slice(0, ++ci);
      if (ci === phrase.length) { deleting = true; setTimeout(tick, 1900); return; }
      setTimeout(tick, 65 + Math.random() * 55);
    } else {
      el.textContent = phrase.slice(0, --ci);
      if (ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; setTimeout(tick, 380); return; }
      setTimeout(tick, 35);
    }
  };
  setTimeout(tick, 550);
})();

/* team: static & centered by default — only switch to a scrolling
   marquee once there are enough cards to actually fill the row */
const teamTrack = document.getElementById('teamTrack');
if (teamTrack) {
  const wrap = teamTrack.closest('.team-wrap');
  const enableTeamScroll = () => {
    if (teamTrack.offsetWidth > wrap.clientWidth + 8) {
      wrap.classList.add('scrolling');
      teamTrack.innerHTML += teamTrack.innerHTML;
    }
  };
  if (document.readyState === 'complete') requestAnimationFrame(enableTeamScroll);
  else window.addEventListener('load', () => requestAnimationFrame(enableTeamScroll));
}

/* count-up numbers */
function countUp(el) {
  const end = +el.dataset.count, suf = el.dataset.suffix || '', dur = 1200, t0 = performance.now();
  (function step(t) {
    const p = Math.min(1, (t - t0) / dur);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf;
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}
const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } }), { threshold: .5 });
document.querySelectorAll('[data-count]').forEach(el => cio.observe(el));

/* tabs */
function showTab(group, key) {
  document.querySelectorAll('[data-pane="' + group + '"]').forEach(p => {
    const on = p.dataset.key === key;
    p.style.display = on ? 'block' : 'none';
    if (on) { p.classList.remove('pane-in'); void p.offsetWidth; p.classList.add('pane-in'); }
  });
  document.querySelectorAll('[data-tab="' + group + '"]').forEach(b => b.classList.toggle('on', b.dataset.key === key));
}
function switchPay(w) { showTab('pay', w); }
function switchRole(r) { showTab('role', r); }

/* alerts */
function show(el, ok, msg) {
  const e = document.getElementById(el); if (!e) return;
  e.className = 'alert ' + (ok ? 'ok' : 'err'); e.textContent = msg;
  e.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function v(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
/* promo codes */
let promoApplied = null;
async function applyPromo() {
  const code = (v('payPromo') || '').trim().toUpperCase();
  if (!code) return show('promoMsg', false, 'Enter a code first.');
  try {
    const r = await fetch('/api/promo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const j = await r.json();
    if (j.ok) { promoApplied = code; show('promoMsg', true, 'Code ' + j.code + ' applied — ' + j.percent + '% off.'); }
    else { promoApplied = null; show('promoMsg', false, j.error || 'Invalid code.'); }
  } catch { promoApplied = null; show('promoMsg', false, 'Backend offline — run npm run dev.'); }
}

/* Stripe checkout */
function alertEl() { return document.getElementById('coAlert') ? 'coAlert' : 'payAlert'; }
async function startCheckout(payload) {
  const A = alertEl();
  try {
    const r = await fetch('/api/create-checkout', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify(payload) });
    const j = await r.json();
    if (j.url) { location.href = j.url; return; }
    if (r.status === 401) { show(A, false, j.error || 'Please log in to pay.'); setTimeout(() => { location.href = 'login.html?next=checkout.html'; }, 900); return; }
    show(A, false, j.error || 'Payment failed.');
  } catch { show(A, false, 'Backend offline — run npm run dev. Or pay with invites/boosts.'); }
}
async function requireLogin() {
  if (getToken() || await loadMe()) return true;
  show(alertEl(), false, 'Please log in or create an account to pay…');
  setTimeout(() => { location.href = 'login.html?next=checkout.html'; }, 900);
  return false;
}
async function payStripe(sId, dId, mId) {
  if (!(await requireLogin())) return;
  const terms = document.getElementById('payTerms');
  if (terms && !terms.checked) return show(alertEl(), false, 'Please agree to the Terms of Service first.');
  const priceId = document.getElementById(sId).value;
  const discordUsername = v(dId);
  const details = mId ? v(mId) : '';
  if (!discordUsername) return show(alertEl(), false, 'Enter your Discord username — you must be in the server.');
  if (details.length < 10) return show(alertEl(), false, 'Tell us what you need built — a sentence or two is required.');
  await startCheckout({ priceId, discordUsername, details, promoCode: promoApplied });
}
async function payCart() {
  if (!(await requireLogin())) return;
  const terms = document.getElementById('payTerms');
  if (terms && !terms.checked) return show(alertEl(), false, 'Please agree to the Terms of Service first.');
  const cart = getCart();
  if (!cart.length) return show(alertEl(), false, 'Your cart is empty — add a build first.');
  const missing = cart.find(x => String(x.details || '').trim().length < 10);
  if (missing) return show(alertEl(), false, 'Describe what you need built for "' + missing.name + '" before paying.');
  const items = [];
  cart.forEach(x => { const n = x.qty || 1; for (let i = 0; i < n; i++) items.push({ priceId: x.priceId, details: x.details }); });
  const discordUsername = v('payDiscord') || (currentUser && currentUser.discord) || '';
  if (!discordUsername) return show(alertEl(), false, 'Your account has no Discord username — contact support.');
  await startCheckout({ items, discordUsername, promoCode: promoApplied });
}

/* ===== login / signup page ===== */
const authForm = document.getElementById('authForm');
if (authForm) {
  const pane = document.getElementById('authPane');
  const signed = document.getElementById('authSignedIn');
  const title = document.getElementById('authTitle');
  const intro = document.getElementById('authIntro');
  const signupFields = document.getElementById('signupFields');
  const loginFields = document.getElementById('loginFields');
  const rememberWrap = document.getElementById('rememberWrap');
  const submitBtn = document.getElementById('authSubmit');
  const toggle = document.getElementById('authToggle');
  const switchTxt = document.getElementById('authSwitch');
  const nextUrl = new URLSearchParams(location.search).get('next') || 'payment.html';

  function setMode(mode) {
    authForm.dataset.mode = mode;
    const signup = mode === 'signup';
    signupFields.style.display = signup ? 'block' : 'none';
    loginFields.style.display = signup ? 'none' : 'block';
    rememberWrap.style.display = signup ? 'none' : 'flex';
    submitBtn.textContent = signup ? 'Create account' : 'Sign in';
    title.textContent = signup ? 'Create your account.' : 'Welcome back.';
    intro.textContent = signup
      ? 'Sign up with your email and Discord username to pay and track orders.'
      : 'Sign in to manage your orders, open tickets, and track commissions.';
    switchTxt.firstChild.nodeValue = signup ? 'Already have an account? ' : "Don't have an account? ";
    toggle.textContent = signup ? 'Sign in' : 'Create one';
    document.getElementById('authMsg').className = 'alert';
  }
  toggle.addEventListener('click', e => { e.preventDefault(); setMode(authForm.dataset.mode === 'signup' ? 'signin' : 'signup'); });
  setMode(location.hash === '#signup' ? 'signup' : 'signin');

  document.getElementById('authLogout').addEventListener('click', async () => { await logOut(); location.href = 'login.html'; });

  authForm.addEventListener('submit', async e => {
    e.preventDefault();
    const mode = authForm.dataset.mode;
    const password = v('authPass');
    if (!password) return show('authMsg', false, 'Enter your password.');
    const isSignup = mode === 'signup';
    const url = isSignup ? '/api/signup' : '/api/login';
    const body = isSignup ? { email: v('authEmail'), discord: v('authDiscord'), name: v('authName'), password } : { user: v('authUser'), password };
    submitBtn.disabled = true;
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (r.ok && j.token) {
        saveSession(j); signedInUI();
        show('authMsg', true, (isSignup ? 'Account created' : 'Signed in') + ' — redirecting…');
        setTimeout(() => { location.href = nextUrl; }, 700);
      } else {
        show('authMsg', false, j.error || 'Something went wrong — try again.');
      }
    } catch { show('authMsg', false, 'Backend offline — run npm run dev (or npm start) and try again.'); }
    finally { submitBtn.disabled = false; }
  });

  loadMe().then(u => {
    if (!u) return;
    pane.style.display = 'none';
    signed.style.display = 'block';
    document.getElementById('authWho').textContent = 'Signed in as @' + u.discord + ' · ' + u.email;
  });
}

/* payment page: prefill Discord from the account (checkout page handles its own) */
const payPlanEl = document.getElementById('payPlan');
if (payPlanEl) {
  loadMe().then(u => {
    if (u) { const discordField = document.getElementById('payDiscord'); if (discordField && !discordField.value) discordField.value = u.discord; }
  });
}

/* contact form */
const cf = document.getElementById('contactForm');
if (cf) cf.addEventListener('submit', async e => {
  e.preventDefault();
  const body = { name: v('cName'), email: v('cEmail'), discord: v('cDiscord'), subject: v('cSubject'), message: v('cMsg') };
  try {
    const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json(); show('cAlert', r.ok, j.message || j.error); if (r.ok) cf.reset();
  } catch { show('cAlert', false, 'Backend offline — email Devcentral10@hotmail.com directly.'); }
});

/* applications */
async function sendApp(role, prefix, alertId, form) {
  if (!document.getElementById(prefix + 'In').checked) return show(alertId, false, 'You must be in the Dev Central Discord to apply.');
  if (!document.getElementById(prefix + 'Terms').checked) return show(alertId, false, 'Please agree to the Terms of Service first.');
  const body = { role, username: v(prefix + 'User'), discordUsername: v(prefix + 'Discord'), age: v(prefix + 'Age'), experience: v(prefix + 'Exp'), skills: v(prefix + 'Skills'), portfolio: v(prefix + 'Port'), whyYou: v(prefix + 'Why'), availability: v(prefix + 'Avail'), inDiscord: true };
  try {
    const r = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json(); show(alertId, r.ok, j.message || j.error); if (r.ok) form.reset();
  } catch { show(alertId, false, 'Backend offline — run npm run dev.'); }
}
const af = document.getElementById('applyForm'); if (af) af.addEventListener('submit', e => { e.preventDefault(); sendApp('developer', 'a', 'aAlert', af); });
const af2 = document.getElementById('applyForm2'); if (af2) af2.addEventListener('submit', e => { e.preventDefault(); sendApp('tester', 'b', 'aAlert2', af2); });
const af3 = document.getElementById('applyForm3'); if (af3) af3.addEventListener('submit', e => { e.preventDefault(); sendApp('promoter', 'p', 'pAlert', af3); });
const af4 = document.getElementById('applyForm4'); if (af4) af4.addEventListener('submit', e => { e.preventDefault(); sendApp('editor', 'e', 'eAlert', af4); });

/* Stripe return — orders are only saved once payment is confirmed */
const qs = new URLSearchParams(location.search);
async function confirmCheckout(sessionId) {
  try {
    const r = await fetch('/api/checkout/confirm', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ session_id: sessionId }) });
    return await r.json();
  } catch { return { ok: false }; }
}
(async () => {
  const A = document.getElementById('coAlert') ? 'coAlert' : 'payAlert';
  if (qs.get('success')) {
    const sid = qs.get('session_id');
    if (sid) {
      const j = await confirmCheckout(sid);
      if (j.ok) {
        clearCart();
        const rc = j.order && j.order.receipt ? ' Receipt ' + j.order.receipt + '.' : '';
        show(A, true, 'Payment successful!' + rc + ' Your order is now in Orders.');
      } else if (j.status && j.status !== 'paid') {
        show(A, false, 'Payment is still processing. Refresh in a moment — the order appears once Stripe confirms it.');
      } else {
        show(A, false, 'Payment received, but we could not save the receipt yet. Refresh in a moment.');
      }
    } else {
      clearCart();
      show(A, true, 'Payment successful! Open a Discord ticket with your receipt + username.');
    }
  }
  if (qs.get('cancelled')) show(A, false, 'Payment cancelled — retry or pay with invites/boosts.');
})();

/* ===== giveaways ===== */
function gwWhen(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function gwLeft(iso) {
  const ms = new Date(iso).getTime() - Date.now();
  if (!(ms > 0)) return 'now';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
  if (d) return d + 'd ' + h + 'h';
  if (h) return h + 'h ' + m + 'm';
  return m + 'm ' + s + 's';
}
function gwStatus(g) {
  if (g.status === 'open') return { label: 'Live', cls: 'live' };
  if (g.status === 'awaiting') return { label: 'Awaiting claim', cls: 'awaiting' };
  if (g.status === 'claimed') return { label: 'Claimed', cls: 'claimed' };
  return { label: 'Closed', cls: 'closed' };
}

/* giveaways page */
(function () {
  const list = document.getElementById('gwList');
  if (!list) return;
  const none = document.getElementById('gwNone');
  const A = 'gwAlert';
  let me = null;

  loadMe().then(u => { me = u; load(); });
  setInterval(() => { if (!document.hidden) load(); }, 30000);
  setInterval(() => {
    list.querySelectorAll('[data-gw-left]').forEach(el => {
      const left = gwLeft(el.dataset.gwLeft);
      el.textContent = left === 'now' ? 'Drawing…' : 'Ends in ' + left;
    });
  }, 1000);

  async function load() {
    try {
      const r = await fetch('/api/giveaways', { headers: authHeaders() });
      const j = await r.json();
      render(j.giveaways || []);
    } catch { show(A, false, 'Could not load giveaways — backend offline.'); }
  }

  function render(items) {
    if (!items.length) {
      list.innerHTML = ''; list.style.display = 'none';
      if (none) none.style.display = 'block';
      return;
    }
    list.style.display = ''; if (none) none.style.display = 'none';
    list.innerHTML = items.map(g => {
      const st = gwStatus(g);
      const isWinner = !!g.youWon;
      let action = '';
      if (g.status === 'open') {
        if (!me) action = '<a class="btn btn-gold" href="login.html?next=giveaways.html">Log in to enter</a>';
        else if (g.entered) action = '<button type="button" class="btn btn-ghost" disabled>You\'re entered</button>';
        else action = '<button type="button" class="btn btn-gold" data-gw-enter="' + esc(g.id) + '">Enter giveaway</button>';
      } else if (g.status === 'awaiting') {
        action = isWinner
          ? '<a class="btn btn-gold" href="my-giveaways.html">You won — claim within 24h</a>'
          : '<span class="give-note">Winner drawn — awaiting contact. It rerolls if unclaimed.</span>';
      } else if (g.status === 'claimed') {
        action = '<span class="give-note">Claimed — prize on its way.</span>';
      } else {
        action = '<span class="give-note">Closed — no eligible entrants.</span>';
      }
      return '<div class="give-card ' + st.cls + '">' +
        '<div class="give-head"><span class="give-badge ' + st.cls + '">' + st.label + '</span>' +
        (g.status === 'open'
          ? '<span class="give-time" data-gw-left="' + esc(g.deadline) + '">Ends in ' + gwLeft(g.deadline) + '</span>'
          : '<span class="give-time">' + (g.drawnAt ? 'Drawn ' : 'Ended ') + gwWhen(g.drawnAt || g.deadline) + '</span>') +
        '</div>' +
        '<h3 class="give-title">' + esc(g.title) + '</h3>' +
        (g.description ? '<p class="give-desc">' + esc(g.description) + '</p>' : '') +
        '<div class="give-prize"><small>Prize</small><b>' + esc(g.prize || g.title) + '</b></div>' +
        '<div class="give-meta"><span>' + g.entries + ' ' + (g.entries === 1 ? 'entry' : 'entries') + '</span>' + (g.status === 'open' ? '<span>Deadline ' + gwWhen(g.deadline) + '</span>' : '') + (g.rerolls ? '<span>' + g.rerolls + ' reroll' + (g.rerolls === 1 ? '' : 's') + '</span>' : '') + '</div>' +
        (g.entered && g.status === 'open' ? '<div class="give-note ok">You\'re in — good luck.</div>' : '') +
        '<div class="give-actions">' + action + '</div>' +
        '</div>';
    }).join('');

    list.querySelectorAll('[data-gw-enter]').forEach(btn => btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const r = await fetch('/api/giveaways/enter', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id: btn.dataset.gwEnter }) });
        const j = await r.json();
        if (r.status === 401) { location.href = 'login.html?next=giveaways.html'; return; }
        if (!r.ok) { btn.disabled = false; show(A, false, j.error || 'Could not enter.'); return; }
        toast(j.already ? 'You\'re already entered' : 'Entry confirmed — good luck');
        load();
      } catch { btn.disabled = false; show(A, false, 'Backend offline — try again.'); }
    }));
  }
})();

/* account -> giveaways tab */
(function () {
  const body = document.getElementById('myGwBody');
  if (!body) return;
  const none = document.getElementById('myGwNone');
  const wins = document.getElementById('myGwWins');
  const entered = document.getElementById('myGwEntered');

  loadMe().then(u => {
    if (!u) { body.style.display = 'none'; if (none) none.style.display = 'block'; return; }
    body.style.display = 'block'; if (none) none.style.display = 'none';
    const av = document.getElementById('myGwAvatar');
    if (av && u.avatar) av.innerHTML = '<img src="' + esc(u.avatar) + '" alt="">';
    load();
  });

  async function load() {
    try {
      const r = await fetch('/api/giveaways/mine', { headers: authHeaders() });
      const j = await r.json();
      renderWins(j.won || []);
      renderEntered(j.entering || [], (j.won || []).map(w => w.id));
    } catch {
      wins.innerHTML = '<div class="box"><p style="color:#ff9b9b;margin:0">Could not load your giveaways — backend offline.</p></div>';
    }
  }

  function row(k, v) { return '<div><span>' + k + '</span><b>' + esc(v) + '</b></div>'; }

  function renderWins(items) {
    if (!items.length) {
      wins.innerHTML = '<div class="box" style="text-align:center;padding:26px"><p style="color:var(--mut);margin:0">No wins yet — enter a live giveaway and check back.</p></div>';
      return;
    }
    wins.innerHTML = items.map(w => {
      const awaiting = w.outcome === 'awaiting';
      const label = awaiting ? 'Awaiting claim' : w.outcome === 'claimed' ? 'Claimed' : w.outcome === 'missed' ? 'Missed' : 'Rerolled';
      return '<div class="give-win ' + (awaiting ? 'awaiting' : w.outcome) + '">' +
        '<div class="give-win-head"><div><small>Giveaway receipt</small><b>' + esc(w.receipt) + '</b></div><span class="order-status' + (w.outcome === 'claimed' ? ' paid' : '') + '">' + label + '</span></div>' +
        '<h3>' + esc(w.title) + '</h3>' +
        '<p>' + esc(w.prize || 'Prize') + '</p>' +
        '<div class="give-receipt">' +
        row('Receipt', w.receipt) + row('Drawn', gwWhen(w.wonAt)) + row('Claim by', gwWhen(w.claimDeadline)) + row('Status', label) +
        '</div>' +
        (awaiting ? '<div class="give-callout"><b>You have until ' + gwWhen(w.claimDeadline) + '.</b><span>Open a Discord ticket with receipt ' + esc(w.receipt) + '. If you don\'t contact us within 24 hours, this win is rerolled.</span><div class="give-callout-actions"><a class="btn btn-gold btn-sm" href="https://discord.gg/UvCXbSAQbb" target="_blank" rel="noopener">Open Discord</a><button type="button" class="btn btn-ghost btn-sm" data-gw-claim="' + esc(w.id) + '">I\'ve contacted support</button></div></div>' : '') +
        (w.outcome === 'missed' || w.outcome === 'rerolled' ? '<div class="give-callout missed"><span>The 24 hour window passed, so this one was rerolled to another entrant.</span></div>' : '') +
        '</div>';
    }).join('');
    wins.querySelectorAll('[data-gw-claim]').forEach(btn => btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const r = await fetch('/api/giveaways/claim', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id: btn.dataset.gwClaim }) });
        const j = await r.json();
        if (!r.ok) { btn.disabled = false; alert(j.error || 'Could not mark your claim.'); return; }
        toast('Claim marked — we\'ll sort delivery in Discord');
        load();
      } catch { btn.disabled = false; alert('Backend offline — try again.'); }
    }));
  }

  function renderEntered(items, wonIds) {
    items = items.filter(g => !(wonIds || []).includes(g.id));
    if (!items.length) {
      entered.innerHTML = '<div class="box" style="text-align:center;padding:22px"><p style="color:var(--mut);margin:0">You haven\'t entered any giveaways yet. <a href="giveaways.html" style="color:var(--gold)">See what\'s live →</a></p></div>';
      return;
    }
    entered.innerHTML = items.map(g => {
      const st = gwStatus(g);
      return '<a class="give-entry" href="giveaways.html">' +
        '<div><b>' + esc(g.title) + '</b><small>' + st.label + ' · ' + g.entries + ' ' + (g.entries === 1 ? 'entry' : 'entries') + '</small></div>' +
        '<span>' + (g.status === 'open' ? 'Ends in ' + gwLeft(g.deadline) : (g.drawnAt ? 'Drawn ' : 'Ended ') + gwWhen(g.drawnAt || g.deadline)) + '</span>' +
        '</a>';
    }).join('');
  }
})();

/* secret staff dot — appears in every footer, bottom-right */
(function () {
  const foot = document.querySelector('footer');
  if (!foot) return;
  const dot = document.createElement('button');
  dot.className = 'staff-dot'; dot.title = ''; dot.setAttribute('aria-label', '·');
  foot.appendChild(dot);

  let staffPw = '';
  let data = null;
  let tab = 'overview';
  let gvEditing = null;

  const lockSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.4"/></svg>';

  function close() {
    const m = document.getElementById('staffModal');
    if (m) m.remove();
    document.body.style.overflow = '';
  }

  async function api(path, opts) {
    const headers = Object.assign({ 'x-staff-pw': staffPw }, (opts && opts.headers) || {});
    const r = await fetch(path, Object.assign({}, opts, { headers }));
    let j = {};
    try { j = await r.json(); } catch {}
    return { r, j };
  }

  function openLogin() {
    close();
    const m = document.createElement('div');
    m.className = 'staff-modal';
    m.id = 'staffModal';
    m.innerHTML =
      '<div class="staff-panel staff-login">' +
      '<button class="staff-close" type="button" aria-label="Close">×</button>' +
      '<div class="staff-lock">' + lockSvg + '</div>' +
      '<div class="crumb">~/ staff / secure</div>' +
      '<h3>Staff access</h3>' +
      '<p>Enter the staff password to open the console.</p>' +
      '<form id="staffLoginForm" autocomplete="off">' +
      '<label for="staffPw">Password</label>' +
      '<input type="password" id="staffPw" autocomplete="current-password" placeholder="••••••••••••">' +
      '<div class="staff-msg" id="staffMsg" role="status"></div>' +
      '<button type="submit" class="btn btn-gold" style="width:100%;justify-content:center">Access console</button>' +
      '</form>' +
      '<p class="staff-hint">Authorised staff only. Every action is logged.</p>' +
      '</div>';
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';

    const panel = m.querySelector('.staff-panel');
    const form = m.querySelector('#staffLoginForm');
    const input = m.querySelector('#staffPw');
    const msg = m.querySelector('#staffMsg');
    const say = (text, kind) => { msg.className = 'staff-msg ' + kind; msg.textContent = text; };

    m.querySelector('.staff-close').addEventListener('click', close);
    m.addEventListener('click', e => { if (e.target === m) close(); });
    m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    setTimeout(() => input.focus(), 60);

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const pw = input.value;
      if (!pw) { say('Enter the password.', 'err'); return; }
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      staffPw = pw;
      const { r, j } = await api('/api/staff');
      btn.disabled = false;
      if (!r.ok) {
        staffPw = '';
        say(j.error || 'Access denied', 'err');
        panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
        input.select();
        return;
      }
      say('Access granted', 'ok');
      setTimeout(() => {
        data = j;
        tab = 'overview';
        renderConsole();
      }, 550);
    });
  }

  function renderConsole() {
    const m = document.getElementById('staffModal');
    if (!m) return;
    m.innerHTML =
      '<div class="staff-panel staff-console">' +
      '<div class="staff-console-head">' +
      '<div><div class="crumb">~/ staff / console</div><h3>Staff console</h3></div>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
      '<button class="staff-close" type="button" aria-label="Close">×</button>' +
      '</div></div>' +
      '<div class="staff-stats">' +
      stat('Users', data.counts.users) + stat('Orders', data.counts.orders) +
      stat('Giveaways', data.counts.giveaways || 0) + stat('Messages', data.counts.messages) +
      '</div>' +
      '<div class="staff-tabs">' +
      ['overview', 'promos', 'users', 'orders', 'giveaways', 'inbox'].map(t =>
        '<button type="button" data-stab="' + t + '"' + (t === tab ? ' class="on"' : '') + '>' + t.charAt(0).toUpperCase() + t.slice(1) + '</button>'
      ).join('') +
      '</div>' +
      '<div class="staff-pane" id="staffPane"></div>' +
      '</div>';

    m.querySelector('.staff-close').addEventListener('click', close);
    m.addEventListener('click', e => { if (e.target === m) close(); });
    m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    m.querySelectorAll('[data-stab]').forEach(btn => btn.addEventListener('click', () => {
      tab = btn.dataset.stab;
      m.querySelectorAll('[data-stab]').forEach(b => b.classList.toggle('on', b.dataset.stab === tab));
      renderPane(tab);
    }));
    renderPane(tab);
  }

  function stat(label, n) {
    return '<div class="staff-stat"><small>' + label + '</small><b>' + n + '</b></div>';
  }

  function renderPane(which) {
    const pane = document.getElementById('staffPane');
    if (!pane) return;
    if (which === 'overview') pane.innerHTML = overviewHTML();
    else if (which === 'promos') { pane.innerHTML = promosHTML(); bindPromos(pane); }
    else if (which === 'users') { pane.innerHTML = usersHTML(); bindUsers(pane); }
    else if (which === 'orders') pane.innerHTML = ordersHTML();
    else if (which === 'giveaways') { pane.innerHTML = giveawaysHTML(); bindGiveaways(pane); }
    else pane.innerHTML = inboxHTML();
  }

  function overviewHTML() {
    const latest = data.orders.slice(0, 5);
    return '<div class="staff-grid2">' +
      '<div class="staff-card"><div class="staff-card-head"><small>Latest orders</small><span>' + data.orders.length + ' total</span></div>' +
      (latest.length ? latest.map(o =>
        '<div class="promo-row"><div><b>' + esc(o.receipt || ('DC-' + String(o.id).slice(-8).toUpperCase())) + '</b><span>' + esc(o.discordUsername || o.email || '') + '</span></div><b>' + money(o.amount) + '</b></div>'
      ).join('') : '<div class="staff-empty">No paid orders yet.</div>') +
      '</div>' +
      '<div class="staff-card"><div class="staff-card-head"><small>Promo codes</small><span>' + data.promos.length + ' active</span></div>' +
      (data.promos.length ? data.promos.map(p =>
        '<div class="promo-row"><b>' + esc(p.code) + '</b><span>' + p.percent + '% off</span></div>'
      ).join('') : '<div class="staff-empty">No promo codes.</div>') +
      '</div>' +
      '</div>' +
      '<div class="staff-card"><div class="staff-card-head"><small>Recent inbox</small><span>last 5</span></div>' +
      (data.messages.slice(0, 5).length ? data.messages.slice(0, 5).map(x =>
        '<div class="staff-msg-item"><b>' + esc(x.name) + ' — ' + esc(x.subject || 'Message') + '</b><small>' + esc(x.email || '') + '</small></div>'
      ).join('') : '<div class="staff-empty">No messages yet.</div>') +
      '</div>';
  }

  function promosHTML() {
    return '<div class="staff-card">' +
      '<div class="staff-card-head"><small>Promo codes</small><span>' + data.promos.length + ' active</span></div>' +
      '<form id="promoForm" class="staff-form-row">' +
      '<input id="promoCode" placeholder="CODE" maxlength="24" autocomplete="off">' +
      '<input id="promoPct" type="number" min="1" max="100" placeholder="% off">' +
      '<button class="btn btn-gold btn-sm" type="submit">Add code</button>' +
      '</form>' +
      '<div class="staff-msg" id="promoMsg" style="margin:10px 0"></div>' +
      '<div id="promoList">' + promoRows() + '</div>' +
      '</div>';
  }

  function promoRows() {
    if (!data.promos.length) return '<div class="staff-empty">No promo codes yet.</div>';
    return data.promos.map(p =>
      '<div class="promo-row"><div><b>' + esc(p.code) + '</b><span>' + p.percent + '% off</span></div>' +
      '<button type="button" class="promo-del" data-del-promo="' + esc(p.code) + '" aria-label="Delete ' + esc(p.code) + '">' + ICON.trash + '</button></div>'
    ).join('');
  }

  function bindPromos(pane) {
    const form = pane.querySelector('#promoForm');
    const msg = pane.querySelector('#promoMsg');
    const say = (t, k) => { msg.className = 'staff-msg ' + k; msg.textContent = t; };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const code = pane.querySelector('#promoCode').value.trim().toUpperCase();
      const percent = pane.querySelector('#promoPct').value;
      if (!code || !percent) { say('Enter a code and a percent.', 'err'); return; }
      const { r, j } = await api('/api/staff/promos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, percent })
      });
      if (r.ok) { data.promos = j.promos; pane.querySelector('#promoList').innerHTML = promoRows(); bindPromoDeletes(pane); form.reset(); say('Code ' + code + ' saved.', 'ok'); toast('Promo ' + code + ' saved'); }
      else say(j.error || 'Could not save code.', 'err');
    });
    bindPromoDeletes(pane);
  }

  function bindPromoDeletes(pane) {
    pane.querySelectorAll('[data-del-promo]').forEach(btn => btn.addEventListener('click', async () => {
      const code = btn.dataset.delPromo;
      if (!confirm('Delete promo code ' + code + '?')) return;
      const { r, j } = await api('/api/staff/promos/delete', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      if (r.ok) { data.promos = j.promos; pane.querySelector('#promoList').innerHTML = promoRows(); bindPromoDeletes(pane); toast('Promo ' + code + ' deleted'); }
      else alert(j.error || 'Could not delete code.');
    }));
  }

  function usersHTML() {
    if (!data.users.length) return '<div class="staff-card"><div class="staff-empty">No accounts yet.</div></div>';
    return '<div class="staff-card"><div class="staff-card-head"><small>Accounts</small><span>' + data.users.length + ' total</span></div>' +
      data.users.map(u =>
        '<div class="staff-user">' +
        '<div class="staff-user-main">' +
        '<span class="staff-av">' + (u.avatar ? '<img src="' + esc(u.avatar) + '" alt="">' : esc((u.name || u.discord || '?').slice(0, 1).toUpperCase())) + '</span>' +
        '<div><b>' + esc(u.name) + '</b><small>@' + esc(u.discord) + ' · ' + esc(u.email) + '</small><small>joined ' + new Date(u.createdAt).toLocaleDateString() + '</small></div>' +
        '</div>' +
        '<div class="staff-user-meta"><span>' + u.orders + ' orders</span><span>' + (u.giveawayWins || 0) + (u.giveawayWins === 1 ? ' gw win' : ' gw wins') + '</span><b>' + money(u.spent) + '</b></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-clear-user="' + esc(u.email) + '">Clear orders</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-clear-gw-user="' + esc(u.email) + '">Clear giveaway history</button>' +
        '</div>'
      ).join('') + '</div>';
  }

  function bindUsers(pane) {
    pane.querySelectorAll('[data-clear-user]').forEach(btn => btn.addEventListener('click', async () => {
      const email = btn.dataset.clearUser;
      const user = data.users.find(u => u.email === email);
      if (!confirm('Clear ALL order history for ' + (user ? (user.name + ' (@' + user.discord + ')') : email) + '?\n\nThis cannot be undone.')) return;
      const { r, j } = await api('/api/staff/orders/clear', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!r.ok) { alert(j.error || 'Could not clear orders.'); return; }
      toast('Cleared ' + j.removed + ' order' + (j.removed === 1 ? '' : 's') + ' for ' + email);
      const fresh = await api('/api/staff');
      if (fresh.r.ok) { data = fresh.j; document.querySelector('.staff-stats') && renderConsole(); }
    }));

    pane.querySelectorAll('[data-clear-gw-user]').forEach(btn => btn.addEventListener('click', async () => {
      const email = btn.dataset.clearGwUser;
      const user = data.users.find(u => u.email === email);
      if (!confirm('Clear ALL giveaway history for ' + (user ? (user.name + ' (@' + user.discord + ')') : email) + '?\n\nThis removes their wins and receipts. This cannot be undone.')) return;
      const { r, j } = await api('/api/staff/giveaways/clear-history', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!r.ok) { alert(j.error || 'Could not clear giveaway history.'); return; }
      toast(j.cleared ? 'Cleared ' + j.cleared + ' giveaway record' + (j.cleared === 1 ? '' : 's') + ' for ' + email : 'No giveaway history to clear for ' + email);
      const fresh = await api('/api/staff');
      if (fresh.r.ok) { data = fresh.j; renderConsole(); }
    }));
  }

  function ordersHTML() {
    if (!data.orders.length) return '<div class="staff-card"><div class="staff-empty">No paid orders yet.</div></div>';
    return '<div class="staff-card"><div class="staff-card-head"><small>All paid orders</small><span>' + data.orders.length + ' total</span></div>' +
      data.orders.map(o => {
        const items = (o.items && o.items.length) ? o.items : [{ name: o.name, amount: o.amount, details: o.details }];
        const receipt = o.receipt || ('DC-' + String(o.id).slice(-8).toUpperCase());
        return '<div class="staff-order">' +
          '<div class="staff-order-top"><b>' + esc(receipt) + '</b><span class="order-status paid">' + esc(o.status) + '</span></div>' +
          '<div class="staff-order-user">' + esc(o.email || '') + ' · @' + esc(o.discordUsername || '') + ' · ' + new Date(o.paidAt || o.createdAt).toLocaleString() + '</div>' +
          items.map(it => '<div class="staff-order-item"><span>' + esc(it.name) + '</span><b>' + money(it.amount) + '</b></div>' +
            (it.details ? '<div class="staff-order-brief"><b>Build brief:</b> ' + esc(it.details) + '</div>' : '<div class="staff-order-brief staff-order-brief-empty">No build brief provided.</div>')).join('') +
          '<div class="staff-order-total"><span>' + (o.promo ? esc(o.promo.code) + ' −' + o.promo.percent + '% · ' : '') + 'subtotal ' + money(o.subtotal != null ? o.subtotal : o.amount) + '</span><b>' + money(o.amount) + '</b></div>' +
          '</div>';
      }).join('') + '</div>';
  }

  function giveawaysHTML() {
    const gs = data.giveaways || [];
    const ed = gvEditing ? gs.find(g => g.id === gvEditing) : null;
    const local = iso => {
      const d = iso ? new Date(iso) : new Date(Date.now() + 7 * 864e5);
      const p = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
    };
    const form =
      '<div class="staff-card">' +
      '<div class="staff-card-head"><small>' + (ed ? 'Edit giveaway' : 'New giveaway') + '</small><span>' + (ed ? 'changes apply immediately' : 'goes live immediately') + '</span></div>' +
      '<form id="gvForm" class="staff-give-form">' +
      '<input id="gvTitle" placeholder="Title — e.g. Free Premium build" maxlength="80" value="' + (ed ? esc(ed.title) : '') + '">' +
      '<input id="gvPrize" placeholder="Prize — e.g. Premium build" maxlength="80" value="' + (ed ? esc(ed.prize) : '') + '">' +
      '<label for="gvDeadline">Deadline</label>' +
      '<input id="gvDeadline" type="datetime-local" value="' + local(ed && ed.deadline) + '">' +
      '<textarea id="gvDesc" placeholder="Details shown on the giveaway card (optional)" maxlength="600">' + (ed ? esc(ed.description) : '') + '</textarea>' +
      '<div class="staff-give-form-actions">' +
      (ed ? '<button type="button" class="btn btn-ghost btn-sm" id="gvCancel">Cancel</button>' : '') +
      '<button type="submit" class="btn btn-gold btn-sm">' + (ed ? 'Save changes' : 'Create giveaway') + '</button>' +
      '</div></form>' +
      '<div class="staff-msg" id="gvMsg" role="status"></div>' +
      '</div>';

    const cards = gs.length ? gs.map(g => {
      const st = gwStatus(g);
      const entries = g.entries || [];
      const winner = g.winner;
      const isOpen = g.status === 'open';
      return '<div class="staff-give ' + st.cls + '">' +
        '<div class="staff-give-head"><div><b>' + esc(g.title) + '</b><small>' + (g.prize ? esc(g.prize) + ' · ' : '') + (isOpen ? 'ends ' + gwWhen(g.deadline) : 'drawn ' + gwWhen(g.drawnAt || g.deadline)) + '</small></div><span class="order-status' + (g.status === 'claimed' ? ' paid' : '') + '">' + st.label + '</span></div>' +
        '<div class="staff-give-meta"><span>' + entries.length + ' ' + (entries.length === 1 ? 'entry' : 'entries') + '</span>' + (g.rerolls ? '<span>' + g.rerolls + ' reroll' + (g.rerolls === 1 ? '' : 's') + '</span>' : '') + '</div>' +
        (g.description ? '<p class="staff-give-desc">' + esc(g.description) + '</p>' : '') +
        (winner ? '<div class="staff-give-winner"><div><small>Winner · receipt ' + esc(winner.receipt) + '</small><b>' + esc(winner.name) + ' <span>@' + esc(winner.discord) + '</span></b><small>' + esc(winner.email) + '</small></div><div><small>' + (winner.claimedAt ? 'claimed ' + gwWhen(winner.claimedAt) : 'claim by ' + gwWhen(winner.claimDeadline)) + '</small><b class="' + (winner.claimedAt ? 'ok' : 'warn') + '">' + (winner.claimedAt ? 'Claimed' : 'Waiting') + '</b></div></div>' : '') +
        (entries.length
          ? '<details class="staff-give-entries"><summary>' + entries.length + ' ' + (entries.length === 1 ? 'entry' : 'entries') + '</summary>' +
            entries.map(e => '<div class="staff-give-entry"><b>' + esc(e.name || e.discord) + '</b><span>@' + esc(e.discord) + ' · ' + esc(e.email) + '</span><small>' + gwWhen(e.at) + '</small></div>').join('') + '</details>'
          : '<div class="staff-empty">No entries yet.</div>') +
        '<div class="staff-give-actions">' +
        (isOpen ? '<button type="button" class="btn btn-ghost btn-sm" data-gv-edit="' + esc(g.id) + '">Edit</button>' : '') +
        (isOpen ? '<button type="button" class="btn btn-gold btn-sm" data-gv-draw="' + esc(g.id) + '">Draw now</button>' : '') +
        (g.status === 'awaiting' ? '<button type="button" class="btn btn-gold btn-sm" data-gv-draw="' + esc(g.id) + '">Re-roll</button>' : '') +
        (g.status === 'awaiting' && winner ? '<button type="button" class="btn btn-ghost btn-sm" data-gv-claim="' + esc(g.id) + '">Mark claimed</button>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm" data-gv-del="' + esc(g.id) + '">Delete</button>' +
        '</div></div>';
    }).join('') : '<div class="staff-card"><div class="staff-empty">No giveaways yet — create one above.</div></div>';

    return form + cards;
  }

  async function refreshStaff() {
    const fresh = await api('/api/staff');
    if (fresh.r.ok) { data = fresh.j; renderConsole(); }
  }

  function bindGiveaways(pane) {
    const form = pane.querySelector('#gvForm');
    const msg = pane.querySelector('#gvMsg');
    const say = (text, kind) => { msg.className = 'staff-msg ' + kind; msg.textContent = text; };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const title = pane.querySelector('#gvTitle').value.trim();
      const prize = pane.querySelector('#gvPrize').value.trim();
      const description = pane.querySelector('#gvDesc').value.trim();
      const deadline = pane.querySelector('#gvDeadline').value;
      if (title.length < 3) return say('Add a title.', 'err');
      if (!deadline) return say('Set a deadline.', 'err');
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      const body = { title, prize, description, deadline: new Date(deadline).toISOString() };
      if (gvEditing) body.id = gvEditing;
      const { r, j } = await api('/api/staff/giveaways', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      btn.disabled = false;
      if (!r.ok) return say(j.error || 'Could not save giveaway.', 'err');
      gvEditing = null;
      toast('Giveaway saved');
      await refreshStaff();
    });

    const cancel = pane.querySelector('#gvCancel');
    if (cancel) cancel.addEventListener('click', () => { gvEditing = null; renderPane('giveaways'); });

    pane.querySelectorAll('[data-gv-edit]').forEach(btn => btn.addEventListener('click', () => {
      gvEditing = btn.dataset.gvEdit;
      renderPane('giveaways');
    }));

    pane.querySelectorAll('[data-gv-draw]').forEach(btn => btn.addEventListener('click', async () => {
      const reroll = btn.textContent.trim() === 'Re-roll';
      if (!confirm(reroll
        ? 'Re-roll to a random remaining entrant? The current winner will be marked as missed.'
        : 'End this giveaway now and draw a random winner?')) return;
      const { r, j } = await api('/api/staff/giveaways/draw', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: btn.dataset.gvDraw })
      });
      if (!r.ok) return alert(j.error || 'Could not draw a winner.');
      toast(reroll ? 'Re-rolled to a new winner' : 'Winner drawn');
      await refreshStaff();
    }));

    pane.querySelectorAll('[data-gv-claim]').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Mark this winner as claimed?')) return;
      const { r, j } = await api('/api/staff/giveaways/claim', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: btn.dataset.gvClaim })
      });
      if (!r.ok) return alert(j.error || 'Could not mark claimed.');
      toast('Marked as claimed');
      await refreshStaff();
    }));

    pane.querySelectorAll('[data-gv-del]').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Delete this giveaway and all its entries? This cannot be undone.')) return;
      const { r, j } = await api('/api/staff/giveaways/delete', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: btn.dataset.gvDel })
      });
      if (!r.ok) return alert(j.error || 'Could not delete.');
      toast('Giveaway deleted');
      await refreshStaff();
    }));
  }

  function inboxHTML() {
    const msgs = data.messages;
    const apps = data.applications;
    return '<div class="staff-grid2">' +
      '<div class="staff-card"><div class="staff-card-head"><small>Messages</small><span>' + data.counts.messages + ' total</span></div>' +
      (msgs.length ? msgs.map(x =>
        '<div class="staff-msg-item"><b>' + esc(x.name) + ' — ' + esc(x.subject || 'Message') + '</b>' +
        '<small>' + esc(x.email || '') + (x.discord ? ' · @' + esc(x.discord) : '') + ' · ' + new Date(x.at || Date.now()).toLocaleString() + '</small>' +
        '<p>' + esc(x.message || '') + '</p></div>'
      ).join('') : '<div class="staff-empty">No messages yet.</div>') +
      '</div>' +
      '<div class="staff-card"><div class="staff-card-head"><small>Applications</small><span>' + data.counts.applications + ' total</span></div>' +
      (apps.length ? apps.map(a =>
        '<div class="staff-msg-item"><b>' + esc(a.role || 'application') + ' — @' + esc(a.discordUsername || a.username || '') + '</b>' +
        '<small>' + new Date(a.at || Date.now()).toLocaleString() + '</small>' +
        (a.experience ? '<p>' + esc(a.experience) + '</p>' : '') + '</div>'
      ).join('') : '<div class="staff-empty">No applications yet.</div>') +
      '</div>' +
      '</div>';
  }

  dot.addEventListener('click', openLogin);
})();

/* ===== motion layer: scroll progress, nav state, cursor glow, card spotlight ===== */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const bar = document.createElement('div');
  bar.id = 'scrollProgress';
  document.body.appendChild(bar);

  const sync = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const y = scrollY;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    document.body.classList.toggle('scrolled', y > 24);
  };
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { sync(); ticking = false; });
  }, { passive: true });
  sync();

  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const glow = document.createElement('div');
    glow.id = 'cursorGlow';
    document.body.appendChild(glow);
    let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() {
      x += (tx - x) * .13; y += (ty - y) * .13;
      glow.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      requestAnimationFrame(loop);
    })();

    document.querySelectorAll('.card,.plan-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }
})();

/* ===== nav pill slides to the clicked tab, then navigates ===== */
(function () {
  const links = document.querySelector('.links');
  const navIn = links && links.closest('.nav-in');
  if (!links || !navIn) return;
  if (!matchMedia('(min-width: 941px)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const active = links.querySelector('a.on:not(.nav-join)');
  if (!active) return;

  const ind = document.createElement('span');
  ind.className = 'nav-ind';
  ind.setAttribute('aria-hidden', 'true');
  navIn.insertBefore(ind, links);
  links.classList.add('has-ind');

  let current = active;
  const place = (a) => {
    const r = a.getBoundingClientRect();
    const pr = navIn.getBoundingClientRect();
    ind.style.width = r.width + 'px';
    ind.style.height = r.height + 'px';
    ind.style.transform = 'translate(' + (r.left - pr.left) + 'px,-50%)';
  };
  const mark = (a) => {
    links.querySelectorAll('a').forEach(x => x.classList.toggle('ind-on', x === a));
  };

  place(active);
  mark(active);
  ind.classList.add('is-on');

  let resizeFrame = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => place(current));
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(current));
  addEventListener('nav:update', () => requestAnimationFrame(() => place(current)));

  links.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.classList.contains('nav-join') || a === current) return;
    const href = a.getAttribute('href');
    if (!href || /^(#|mailto:|tel:|https?:|javascript:)/i.test(href)) return;
    e.preventDefault();
    current = a;
    links.querySelectorAll('a.on').forEach(x => x.classList.remove('on'));
    a.classList.add('on');
    mark(a);
    place(a);
    setTimeout(() => { location.href = href; }, 420);
  });
})();

/* ===== smooth page transitions (fallback for browsers without cross-document VT) ===== */
(function () {
  if ('startViewTransition' in document) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!href || /^(#|mailto:|tel:|https?:|javascript:)/i.test(href)) return;
    if (!/\.html(?:[?#].*)?$/i.test(href) && href !== '/' && href !== './') return;
    e.preventDefault();
    document.body.classList.add('page-leaving');
    setTimeout(() => { location.href = href; }, 160);
  });
})();

/* copy-row buttons — meow-style click to copy */
document.querySelectorAll('.copy-row').forEach(row => {
  row.addEventListener('click', () => {
    const val = row.getAttribute('data-copy') || '';
    const done = () => {
      row.classList.add('copied');
      const ic = row.querySelector('.copy-ic');
      const orig = ic ? ic.innerHTML : '';
      if (ic) ic.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2fd08c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      setTimeout(() => { if (ic) ic.innerHTML = orig; row.classList.remove('copied'); }, 1600);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(val).then(done).catch(() => {
      const ta = document.createElement('textarea'); ta.value = val;
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); done();
    });
    else done();
  });
});

/* ===== custom dropdowns (progressive enhancement over <select>) ===== */
(function () {
  const caret = '<svg class="csel-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const check = '<svg class="csel-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const split = label => {
    const i = label.lastIndexOf(' · ');
    return i === -1 ? { name: label, price: '' } : { name: label.slice(0, i), price: label.slice(i + 3) };
  };
  let open = null, hi = -1;
  const closeAll = () => {
    if (!open) return;
    open.wrap.classList.remove('open', 'up');
    open.btn.setAttribute('aria-expanded', 'false');
    open = null;
  };
  document.addEventListener('click', e => { if (open && !open.wrap.contains(e.target)) closeAll(); });
  document.addEventListener('focusin', e => { if (open && !open.wrap.contains(e.target)) closeAll(); });
  document.addEventListener('click', e => {
    const lab = e.target.closest('label[for]');
    if (!lab) return;
    const f = document.getElementById(lab.getAttribute('for'));
    if (!f || !f.classList.contains('csel-native')) return;
    const b = f.closest('.csel') && f.closest('.csel').querySelector('.csel-btn');
    if (b) { e.preventDefault(); b.click(); b.focus(); }
  });

  document.querySelectorAll('select').forEach(sel => {
    if (sel.dataset.enhanced) return;
    sel.dataset.enhanced = '1';

    const wrap = document.createElement('div'); wrap.className = 'csel';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'csel-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const pop = document.createElement('div'); pop.className = 'csel-pop'; pop.setAttribute('role', 'listbox');

    const list = [];
    const makeOpt = o => {
      const { name, price } = split(o.textContent.trim());
      const el = document.createElement('div');
      el.className = 'csel-opt'; el.setAttribute('role', 'option'); el.dataset.value = o.value;
      el.innerHTML = check + '<span class="csel-name">' + esc(name) + '</span>' + (price ? '<span class="csel-price">' + esc(price) + '</span>' : '');
      const entry = { value: o.value, name, price, el };
      el.addEventListener('click', () => pick(entry));
      list.push(entry);
      return el;
    };

    Array.from(sel.children).forEach(node => {
      if (node.tagName === 'OPTGROUP') {
        const g = document.createElement('div'); g.className = 'csel-group';
        g.innerHTML = '<span class="csel-group-t">' + esc(node.label) + '</span>';
        Array.from(node.children).forEach(o => g.appendChild(makeOpt(o)));
        pop.appendChild(g);
      } else if (node.tagName === 'OPTION') {
        const g = document.createElement('div'); g.className = 'csel-group';
        g.appendChild(makeOpt(node));
        pop.appendChild(g);
      }
    });

    const sync = () => {
      const cur = list.find(x => x.value === sel.value) || list[0];
      if (!cur) return;
      btn.innerHTML = '<span class="csel-val"><span class="csel-name">' + esc(cur.name) + '</span>' +
        (cur.price ? '<span class="csel-price">' + esc(cur.price) + '</span>' : '') + '</span>' + caret;
      list.forEach(x => {
        x.el.classList.toggle('on', x.value === sel.value);
        x.el.setAttribute('aria-selected', x.value === sel.value ? 'true' : 'false');
      });
    };

    sel.addEventListener('change', sync);
    const move = dir => {
      if (!list.length) return;
      hi = Math.max(0, Math.min(list.length - 1, hi + dir));
      list.forEach((x, i) => x.el.classList.toggle('hi', i === hi));
      list[hi].el.scrollIntoView({ block: 'nearest' });
    };

    const pick = entry => {
      sel.value = entry.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync(); closeAll(); btn.focus();
    };

    const openPanel = () => {
      closeAll();
      open = { wrap, btn };
      wrap.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      hi = Math.max(0, list.findIndex(x => x.value === sel.value));
      list.forEach((x, i) => x.el.classList.toggle('hi', i === hi));
      if (list[hi]) list[hi].el.scrollIntoView({ block: 'nearest' });
      wrap.classList.toggle('up', btn.getBoundingClientRect().bottom + pop.offsetHeight + 16 > innerHeight);
    };

    btn.addEventListener('click', () => {
      if (wrap.classList.contains('open')) closeAll();
      else openPanel();
    });

    wrap.addEventListener('keydown', e => {
      if (!wrap.classList.contains('open')) {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPanel(); }
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); closeAll(); btn.focus(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (list[hi]) pick(list[hi]); }
      else if (e.key === 'Tab') closeAll();
    });

    const form = sel.closest('form');
    if (form) form.addEventListener('reset', () => setTimeout(sync, 0));

    sel.classList.add('csel-native');
    sel.tabIndex = -1;
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(btn);
    wrap.appendChild(pop);
    wrap.appendChild(sel);
    sync();
  });
})();
