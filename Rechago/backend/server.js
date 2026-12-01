// Rechago demo server - Node.js + Express + JSON file storage.
// DEMO ONLY: passwords are stored in plain text and nothing here is real money.
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const DB_FILE = path.join(ROOT, 'data', 'db.json');
const PORT = process.env.PORT || 3000;
const START_BALANCE = 1000;      // demo wallet balance (INR, fictional)
const START_COINS = 1000000;     // demo coins (fictional)
const MAX_CREDIT = 10000;        // max demo credit per request
const PAGES = ['index', 'login', 'dashboard', 'recharge', 'wallet', 'history', 'profile', 'analytics', 'themes', 'help'];

// Fictional sample plans - NOT real operator offers.
const PLANS = [
  { id: 'b1', name: 'Starter Bundle', category: 'Bundle', price: 149, validity: 28, benefits: ['1.5 GB/day data', 'Unlimited voice', '100 SMS/day'] },
  { id: 'b2', name: 'Family Bundle', category: 'Bundle', price: 299, validity: 28, benefits: ['2 GB/day data', 'Unlimited voice', '100 SMS/day'] },
  { id: 'b3', name: 'Mega Bundle', category: 'Bundle', price: 599, validity: 84, benefits: ['2 GB/day data', 'Unlimited voice', '100 SMS/day'] },
  { id: 'd1', name: 'Data Booster 2GB', category: 'Data', price: 29, validity: 2, benefits: ['2 GB high-speed data'] },
  { id: 'd2', name: 'Data Pack 12GB', category: 'Data', price: 99, validity: 30, benefits: ['12 GB high-speed data'] },
  { id: 'd3', name: 'Data Pack 50GB', category: 'Data', price: 349, validity: 30, benefits: ['50 GB high-speed data', 'Night-time bonus data'] },
  { id: 'o1', name: 'StreamLite', category: 'OTT', price: 199, validity: 28, benefits: ['Sample video app access', '1 GB/day data'] },
  { id: 'o2', name: 'StreamMax', category: 'OTT', price: 449, validity: 56, benefits: ['Sample video + music access', '2 GB/day data'] },
  { id: 'o3', name: 'Music Plus', category: 'OTT', price: 129, validity: 28, benefits: ['Sample music app access', '500 MB/day data'] },
  { id: 'v1', name: 'Talk 200', category: 'Voice', price: 79, validity: 28, benefits: ['200 local minutes'] },
  { id: 'v2', name: 'Talk Unlimited', category: 'Voice', price: 189, validity: 28, benefits: ['Unlimited local calls', '300 MB data'] },
  { id: 'v3', name: 'Talk Quarterly', category: 'Voice', price: 459, validity: 84, benefits: ['Unlimited local calls', '6 GB data'] },
  { id: 's1', name: 'SMS 100', category: 'SMS', price: 19, validity: 28, benefits: ['100 SMS'] },
  { id: 's2', name: 'SMS 500', category: 'SMS', price: 49, validity: 56, benefits: ['500 SMS'] },
  { id: 's3', name: 'SMS Annual', category: 'SMS', price: 199, validity: 365, benefits: ['3000 SMS'] }
];

// Operators (names only; plan prices are fictional and vary a little per operator) and circles.
const OPERATORS = { jio: { name: 'Jio', mult: 1 }, airtel: { name: 'Airtel', mult: 1.1 }, vi: { name: 'Vi', mult: 0.95 }, bsnl: { name: 'BSNL', mult: 0.85 } };
const CIRCLES = ['Tamil Nadu', 'Chennai', 'Karnataka', 'Kerala', 'Andhra Pradesh & Telangana', 'Maharashtra', 'Delhi NCR', 'Other'];
const plansFor = op => PLANS.map(p => ({ ...p, price: Math.max(9, Math.round(p.price * op.mult)) }));
const app = express();
app.use(express.json({ limit: '10kb' }));
const sessions = new Map();       // token -> { id, exp }
const SESSION_MS = 12 * 60 * 60 * 1000;
const attempts = new Map();       // ip -> { n, until } (login brute-force guard)
const hashPw = pw => { const salt = crypto.randomBytes(16).toString('hex'); return 'scrypt$' + salt + '$' + crypto.scryptSync(pw, salt, 32).toString('hex'); };
const checkPw = (user, pw) => {
  if (!user.password.startsWith('scrypt$')) return user.password === pw;   // legacy plain-text accounts still work
  const [, salt, h] = user.password.split('$');
  return crypto.timingSafeEqual(Buffer.from(h, 'hex'), crypto.scryptSync(pw, salt, 32));
};
const pwFails = new Map();        // userId -> { n, until } (password-guess lock for wallet/recharge)
const badPw = (user, pw) => {
  const f = pwFails.get(user.id) || { n: 0, until: 0 };
  if (f.until > Date.now()) return true;
  if (checkPw(user, pw)) { pwFails.delete(user.id); return false; }
  if (++f.n >= 5) { f.until = Date.now() + 60000; f.n = 0; }
  pwFails.set(user.id, f); return true;
};
const newSession = id => { const t = crypto.randomBytes(24).toString('hex'); sessions.set(t, { id, exp: Date.now() + SESSION_MS }); return t; };       // token -> account id (in memory; cleared on restart)
const lastRecharge = new Map();   // "id:plan" -> timestamp (duplicate-request guard)

// ---------- helpers ----------
function loadDb() {
  try {
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    db.users = Array.isArray(db.users) ? db.users : [];
    db.transactions = Array.isArray(db.transactions) ? db.transactions : [];
    return db;
  } catch (e) {
    return { users: [], transactions: [] };
  }
}
function saveDb(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
const ok = (res, data = {}, status = 200) => res.status(status).json({ ok: true, ...data });
const fail = (res, status, message, code) => res.status(status).json({ ok: false, message, code });
const safe = fn => (req, res) => {
  try { fn(req, res); } catch (e) { console.error(e); fail(res, 500, 'Something went wrong on the server. Please try again.'); }
};
function auth(req, res, next) {
  const s = sessions.get(req.get('x-token'));
  if (s && s.exp < Date.now()) sessions.delete(req.get('x-token'));
  const id = s && s.exp >= Date.now() ? s.id : null;
  if (!id) return fail(res, 401, 'Please sign in again.');
  req.userId = id;
  next();
}
const publicUser = u => ({ id: u.id, displayName: u.displayName, createdAt: u.createdAt });
const newId = (prefix, list) => {
  let id;
  do { id = prefix + crypto.randomInt(10000000, 99999999); } while (list.some(x => x.id === id));
  return id;
};
const cleanName = v => String(v || '').trim().replace(/\s+/g, ' ');
function addTxn(db, userId, type, description, amount, category) {
  const txn = {
    id: 'TXN' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString('hex').toUpperCase(),
    accountId: userId, type, description, amount, category: category || null,
    status: 'Success', createdAt: new Date().toISOString()
  };
  db.transactions.push(txn);
  return txn;
}

// ---------- API ----------
app.get('/api/circles', safe((req, res) => ok(res, { circles: CIRCLES })));
app.get('/api/plans', safe((req, res) => {
  const op = OPERATORS[req.query.operator];
  if (!op) return fail(res, 400, 'Choose a valid operator.', 'OPERATOR');
  ok(res, { plans: plansFor(op) });
}));

app.post('/api/signup', safe((req, res) => {
  const displayName = cleanName(req.body.displayName);
  const password = String(req.body.password || '');
  if (displayName.length < 2 || displayName.length > 30) return fail(res, 400, 'Display name must be 2 to 30 characters.', 'NAME');
  if (password.length < 4) return fail(res, 400, 'Password must be at least 4 characters.', 'PASSWORD');
  const db = loadDb();
  const user = { id: newId('RG', db.users), displayName, password: hashPw(password), balance: START_BALANCE, coins: START_COINS, createdAt: new Date().toISOString() };
  db.users.push(user);
  saveDb(db);
  const token = newSession(user.id);
  ok(res, { token, user: publicUser(user) }, 201);
}));

app.post('/api/login', safe((req, res) => {
  const id = String(req.body.accountId || '').trim().toUpperCase();
  const password = String(req.body.password || '');
  if (!id || !password) return fail(res, 400, 'Enter your account ID and password.');
  const a = attempts.get(req.ip) || { n: 0, until: 0 };
  if (a.until > Date.now()) return fail(res, 429, 'Too many attempts. Wait a minute and try again.');
  const user = loadDb().users.find(u => u.id === id);
  if (!user || !checkPw(user, password)) { a.n++; if (a.n >= 5) a.until = Date.now() + 60000; attempts.set(req.ip, a); return fail(res, 401, 'Account ID or password is incorrect.', 'LOGIN'); }
  attempts.delete(req.ip);
  const token = newSession(user.id);
  ok(res, { token, user: publicUser(user) });
}));

app.post('/api/logout', (req, res) => { sessions.delete(req.get('x-token')); ok(res); });

app.get('/api/account/:id', auth, safe((req, res) => {
  if (req.params.id !== req.userId) return fail(res, 403, 'Not allowed.');
  const user = loadDb().users.find(u => u.id === req.userId);
  if (!user) return fail(res, 404, 'Account not found.');
  ok(res, { user: publicUser(user) });
}));

app.get('/api/transactions', auth, safe((req, res) => {
  const list = loadDb().transactions.filter(t => t.accountId === req.userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  ok(res, { transactions: list });
}));

app.post('/api/wallet/unlock', auth, safe((req, res) => {
  const user = loadDb().users.find(u => u.id === req.userId);
  if (!user) return fail(res, 404, 'Account not found.');
  if (badPw(user, String(req.body.password || ''))) return fail(res, 403, 'Wrong password. Wallet stays locked.');
  ok(res, { balance: user.balance, coins: user.coins });
}));

app.post('/api/wallet/add-demo', auth, safe((req, res) => {
  const db = loadDb();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return fail(res, 404, 'Account not found.');
  if (badPw(user, String(req.body.password || ''))) return fail(res, 403, 'Wallet is locked. Unlock it again.');
  const amount = Number(req.body.amount);
  if (!Number.isInteger(amount) || amount <= 0 || amount > MAX_CREDIT)
    return fail(res, 400, `Enter a whole number from 1 to ${MAX_CREDIT}.`, 'AMOUNT');
  user.balance += amount;
  const txn = addTxn(db, user.id, 'credit', 'Money added to wallet', amount);
  saveDb(db);
  ok(res, { balance: user.balance, transaction: txn });
}));

app.post('/api/recharge', auth, safe((req, res) => {
  const op = OPERATORS[req.body.operator];
  if (!op) return fail(res, 400, 'Choose a valid operator.', 'OPERATOR');
  const circle = CIRCLES.includes(req.body.circle) ? req.body.circle : null;
  if (!circle) return fail(res, 400, 'Choose a valid circle.', 'CIRCLE');
  const plan = plansFor(op).find(p => p.id === req.body.planId);
  if (!plan) return fail(res, 400, 'Plan not found.');
  const mobile = String(req.body.mobile || '');
  if (!/^[6-9]\d{9}$/.test(mobile)) return fail(res, 400, 'Enter a valid 10-digit mobile number.', 'MOBILE');
  const key = req.userId + ':' + plan.id + ':' + mobile;
  if (Date.now() - (lastRecharge.get(key) || 0) < 2000) return fail(res, 429, 'Duplicate request ignored. Please wait a moment.');
  const db = loadDb();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return fail(res, 404, 'Account not found.');
  if (badPw(user, String(req.body.password || ''))) return fail(res, 403, 'Wrong password (5 wrong tries lock it for 1 minute). Recharge not done.', 'AUTH');
  if (user.balance < plan.price) return fail(res, 400, 'Not enough wallet balance for this plan.', 'INSUFFICIENT');
  lastRecharge.set(key, Date.now());
  user.balance -= plan.price;
  const txn = addTxn(db, user.id, 'recharge', plan.name + ' · ' + op.name + ' · ' + mobile.slice(0, 2) + 'xxxxx' + mobile.slice(-3), plan.price, plan.category);
  txn.operator = op.name; txn.circle = circle; txn.mobile = mobile.slice(0, 2) + 'xxxxx' + mobile.slice(-3);
  saveDb(db);
  ok(res, { transaction: txn });
}));

app.post('/api/profile', auth, safe((req, res) => {
  const displayName = cleanName(req.body.displayName);
  if (displayName.length < 2 || displayName.length > 30) return fail(res, 400, 'Display name must be 2 to 30 characters.');
  const db = loadDb();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return fail(res, 404, 'Account not found.');
  user.displayName = displayName;
  saveDb(db);
  ok(res, { user: publicUser(user) });
}));

app.use('/api', (req, res) => fail(res, 404, 'Not found.'));

// ---------- static files (only public folders; never /data or /backend) ----------
app.use('/css', express.static(path.join(ROOT, 'css')));
app.use('/js', express.static(path.join(ROOT, 'js')));
app.use('/assets', express.static(path.join(ROOT, 'assets')));
app.get('/', (req, res) => res.sendFile(path.join(ROOT, 'index.html')));
app.get('/:page.html', (req, res, next) => {
  if (!PAGES.includes(req.params.page)) return next();
  res.sendFile(path.join(ROOT, req.params.page + '.html'));
});
app.use((err, req, res, next) => fail(res, 400, 'Invalid request.'));
app.use((req, res) => res.status(404).send('Page not found. <a href="/">Go home</a>'));

app.listen(PORT, () => console.log(`Rechago running at http://localhost:${PORT}  (demo only)`));
