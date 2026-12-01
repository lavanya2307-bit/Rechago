/* Shared helpers: API calls, session, theme, navigation. Loaded BEFORE page scripts. */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const fmtDate = iso => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

/* ---- session (demo only, NOT secure authentication) ---- */
const session = {
  get token() { return localStorage.getItem('rg_token'); },
  get user() { try { return JSON.parse(localStorage.getItem('rg_user')); } catch (e) { return null; } },
  save(token, user) { localStorage.setItem('rg_token', token); localStorage.setItem('rg_user', JSON.stringify(user)); },
  setUser(user) { localStorage.setItem('rg_user', JSON.stringify(user)); },
  clear() { localStorage.removeItem('rg_token'); localStorage.removeItem('rg_user'); }
};
function logout() { const t = session.token; session.clear(); if (t) fetch('/api/logout', { method: 'POST', headers: { 'x-token': t } }).catch(() => {}); location.href = 'login.html'; }

/* ---- API helper: always returns parsed JSON or throws Error(message) ---- */
async function api(path, { method = 'GET', body, noRedirect } = {}) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (session.token) opts.headers['x-token'] = session.token;
  if (body) opts.body = JSON.stringify(body);
  let res, data;
  try { res = await fetch(path, opts); data = await res.json(); }
  catch (e) { throw new Error('Network problem. Please check the server and try again.'); }
  if (res.status === 401 && !noRedirect) { logout(); }
  if (!res.ok || !data.ok) { const err = new Error(data.message || 'Something went wrong.'); err.code = data.code; throw err; }
  return data;
}

function toast(msg, isError) {
  const t = $('#toast'); if (!t) return;
  t.textContent = (isError ? '! ' : '✓ ') + msg;
  t.style.display = 'block';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.style.display = 'none'; }, 3500);
}

/* ---- theme ---- */
const PRESETS = { sky: 'Sky Blue', ocean: 'Ocean', lavender: 'Lavender', pink: 'Pink', mint: 'Mint', sunset: 'Sunset', gold: 'Royal Gold', dark: 'Midnight / Dark' };
function lum(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function darken(hex, f) { // f: 0..1 amount to darken
  return '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.substr(i, 2), 16) * (1 - f)).toString(16).padStart(2, '0')).join('');
}
function applyTheme(t) {
  const root = document.documentElement;
  root.removeAttribute('style'); root.dataset.font = localStorage.getItem('rg_font') || 'modern';
  if (t && t.preset === 'custom' && /^#[0-9a-f]{6}$/i.test(t.color || '')) {
    let c = t.color; if (lum(c) > 0.35) c = darken(c, 0.45); // keep readable on white
    root.dataset.theme = 'custom';
    root.style.setProperty('--accent', c);
    root.style.setProperty('--accent-dark', darken(c, 0.2));
    root.style.setProperty('--on-accent', lum(c) > 0.4 ? '#000' : '#fff');
  } else {
    root.dataset.theme = t && PRESETS[t.preset] ? t.preset : 'sky';
  }
}
const FONTS = { modern: 'Modern (Poppins)', elegant: 'Elegant (Playfair)', tech: 'Tech (Mono)' };
function getTheme() { try { return JSON.parse(localStorage.getItem('rg_theme')) || { preset: 'sky' }; } catch (e) { return { preset: 'sky' }; } }
function setTheme(t) { localStorage.setItem('rg_theme', JSON.stringify(t)); applyTheme(t); }
applyTheme(getTheme());

/* ---- navigation ---- */
const NAV = [['dashboard', 'Dashboard'], ['recharge', 'Recharge'], ['wallet', 'Wallet'], ['history', 'History'], ['profile', 'Profile'], ['analytics', 'Analytics'], ['themes', 'Themes'], ['help', 'Help']];
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (page === 'index' || page === 'login') return;
  if (!session.token) { location.href = 'login.html'; return; }
  const links = NAV.map(([p, label]) => `<a href="${p}.html"${p === page ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  $('#nav').innerHTML = `<nav class="nav" aria-label="Main"><div class="nav-in">
    <a class="brand" href="dashboard.html"><img src="assets/logo.svg" alt="">Rechago</a>
    <button class="secondary menu-btn" id="menuBtn" aria-expanded="false" aria-controls="links">Menu</button>
    <div class="links" id="links">${links}<a href="#" id="logoutLink">Logout</a></div></div></nav>`;
  const TABS = [['dashboard','Home','🏠'],['recharge','Recharge','📱'],['wallet','Wallet','👛'],['history','History','🧾'],['profile','Profile','👤']];
  document.body.insertAdjacentHTML('beforeend', `<nav class="tabbar" aria-label="Quick">${TABS.map(([p, l, i]) => `<a href="${p}.html"${p === page ? ' aria-current="page"' : ''}><span aria-hidden="true">${i}</span>${l}</a>`).join('')}</nav>`);
  $('#menuBtn').onclick = e => { const o = $('#links').classList.toggle('open'); e.target.setAttribute('aria-expanded', o); };
  $('#logoutLink').onclick = e => { e.preventDefault(); logout(); };
});
