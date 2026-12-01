const OPS = { jio: 'Jio', airtel: 'Airtel', vi: 'Vi', bsnl: 'BSNL' };
const DOT = { jio: '#0a4da2', airtel: '#e40000', vi: '#e60073', bsnl: '#16a34a' };
const CATS = ['All', 'Bundle', 'Data', 'OTT', 'Voice', 'SMS'];
let plans = [], cat = 'All', op = null, chosen = null, pending = false, loadedKey = '';
const RK = 'rg_recent_' + (session.user ? session.user.id : '');
const recent = () => { try { return JSON.parse(localStorage.getItem(RK)) || []; } catch (e) { return []; } };
const validNum = v => /^[6-9]\d{9}$/.test(v);
const maskNum = v => v.slice(0, 2) + 'xxxxx' + v.slice(-3);

function renderOps() {
  $('#ops').innerHTML = Object.entries(OPS).map(([k, n]) => `<button class="chip op" type="button" data-o="${k}" aria-pressed="${op === k}"><i style="background:${DOT[k]}"></i>${n}</button>`).join('');
  document.querySelectorAll('#ops .chip').forEach(b => b.onclick = () => { op = b.dataset.o; renderOps(); ready(); });
}
function renderRecent() {
  const r = recent();
  $('#recent').innerHTML = r.length ? `<p class="muted" style="margin:0">Recent numbers (saved on this device)</p><div class="chips">${r.map((x, i) => `<button class="chip" type="button" data-i="${i}">${esc(maskNum(x.mobile))} &middot; ${esc(OPS[x.op])}</button>`).join('')}<button class="chip" type="button" id="clearRecent">Clear</button></div>` : '';
  document.querySelectorAll('#recent [data-i]').forEach(b => b.onclick = () => { const x = r[b.dataset.i]; $('#mob').value = x.mobile; $('#circle').value = x.circle; op = x.op; renderOps(); ready(); });
  const c = $('#clearRecent'); if (c) c.onclick = () => { localStorage.removeItem(RK); renderRecent(); };
}
function saveRecent(mobile, op, circle) {
  const r = recent().filter(x => x.mobile !== mobile); r.unshift({ mobile, op, circle });
  localStorage.setItem(RK, JSON.stringify(r.slice(0, 4))); renderRecent();
}
async function ready() {
  const m = $('#mob').value;
  $('#numErr').textContent = m.length === 10 && !validNum(m) ? 'Mobile number must start with 6, 7, 8 or 9.' : '';
  const ok = validNum(m) && op;
  $('#plansBox').hidden = !ok; if (!ok) return;
  $('#sum').textContent = `Recharging ${maskNum(m)} on ${OPS[op]} \u00b7 ${$('#circle').value}`;
  if (loadedKey !== op) {
    try { plans = (await api('/api/plans?operator=' + op)).plans; loadedKey = op; }
    catch (e) { $('#plans').textContent = e.message; return; }
  }
  render();
}
function renderCats() {
  $('#cats').innerHTML = CATS.map(c => `<button class="chip" type="button" data-c="${c}" aria-pressed="${c === cat}">${c}</button>`).join('');
  document.querySelectorAll('#cats .chip').forEach(b => b.onclick = () => { cat = b.dataset.c; renderCats(); render(); });
}
function render() {
  const q = $('#q').value.trim().toLowerCase(), sort = $('#sort').value;
  const list = plans.filter(p => (cat === 'All' || p.category === cat) && (!q || (p.name + ' ' + p.category + ' ' + p.benefits.join(' ')).toLowerCase().includes(q)));
  if (sort === 'asc') list.sort((a, b) => a.price - b.price);
  if (sort === 'desc') list.sort((a, b) => b.price - a.price);
  if (sort === 'val') list.sort((a, b) => b.validity - a.validity);
  $('#count').textContent = list.length + ' plan(s) shown';
  $('#plans').innerHTML = list.length ? list.map(p => `<div class="card plan"><div><span class="badge">${esc(p.category)}</span> ${['b1','d2','o1'].includes(p.id) ? '<span class="badge">&#9733; Popular</span>' : ''}</div>
    <h2>${esc(p.name)}</h2><div class="price">${money(p.price)}</div><div class="muted">Validity: ${p.validity} days</div>
    <ul>${p.benefits.map(b => `<li>${esc(b)}</li>`).join('')}</ul><button data-id="${p.id}">Recharge</button></div>`).join('')
    : '<p class="muted">No plans match your search.</p>';
  document.querySelectorAll('#plans button').forEach(b => b.onclick = () => openDialog(b.dataset.id));
}
function openDialog(id) {
  chosen = plans.find(p => p.id === id);
  $('#dTitle').textContent = 'Confirm recharge';
  $('#dBody').innerHTML = `<p><b>${esc(chosen.name)}</b> (${esc(chosen.category)})<br>${money(chosen.price)} &middot; ${chosen.validity} days</p>
    <p class="muted" style="margin:0">Number: <b>${esc($('#mob').value)}</b><br>Operator: <b>${esc(OPS[op])}</b> &middot; ${esc($('#circle').value)}</p>
    <label for="rpw">Account password (to authorise)</label><input id="rpw" type="password" autocomplete="current-password" placeholder="Enter your password">
    <p class="muted">The amount is deducted from your wallet balance.</p>`;
  $('#dErr').textContent = ''; $('#dOk').hidden = false; $('#dOk').disabled = false; $('#dCancel').textContent = 'Cancel';
  $('#dlg').showModal(); setTimeout(() => $('#rpw') && $('#rpw').focus(), 50);
}
$('#dCancel').onclick = () => $('#dlg').close();
$('#dlg').addEventListener('close', () => { $('#dBody').innerHTML = ''; });
$('#dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#dOk').hidden && e.target.id === 'rpw') $('#dOk').click(); });
$('#dOk').onclick = async () => {
  const password = ($('#rpw') || {}).value || '';
  if (!password) { $('#dErr').textContent = 'Enter your account password to confirm.'; return; }
  if (pending) return;
  pending = true; $('#dOk').disabled = true;
  const mobile = $('#mob').value, circle = $('#circle').value;
  try {
    const d = await api('/api/recharge', { method: 'POST', body: { planId: chosen.id, mobile, operator: op, circle, password } });
    saveRecent(mobile, op, circle);
    $('#dTitle').textContent = 'Recharge successful';
    $('#dBody').innerHTML = `<p>${esc(chosen.name)} for ${money(chosen.price)}<br>${esc(maskNum(mobile))} &middot; ${esc(OPS[op])}<br>Transaction ID: <b>${esc(d.transaction.id)}</b></p><p><a href="history.html">View in History</a></p>`;
    $('#dOk').hidden = true; $('#dCancel').textContent = 'Close';
  } catch (e) {
    if (e.code === 'AUTH' && $('#rpw')) { $('#rpw').value = ''; $('#rpw').focus(); }
    $('#dErr').innerHTML = esc(e.message) + (e.code === 'INSUFFICIENT' ? ' <a href="wallet.html">Go to Wallet</a>' : '');
    $('#dOk').disabled = false;
  } finally { pending = false; }
};
$('#mob').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10); ready(); };
$('#circle').onchange = ready; $('#q').oninput = render; $('#sort').onchange = render;
(async () => {
  renderOps(); renderCats(); renderRecent();
  try { const c = (await api('/api/circles')).circles; $('#circle').innerHTML = c.map(x => `<option>${esc(x)}</option>`).join(''); $('#circle').value = 'Tamil Nadu'; }
  catch (e) { $('#numErr').textContent = e.message; }
})();
