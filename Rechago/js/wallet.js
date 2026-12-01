let pw = null; // kept in memory only while unlocked; lost on refresh (wallet re-locks)
function showLocked() { pw = null; $('#locked').hidden = false; $('#open').hidden = true; $('#pw').value = ''; }
function showBalance(d) { $('#bal').textContent = money(d.balance); $('#coins').textContent = Number(d.coins).toLocaleString('en-IN'); }
$('#unlockForm').onsubmit = async e => {
  e.preventDefault(); $('#uErr').textContent = '';
  const p = $('#pw').value;
  if (!p) { $('#uErr').textContent = 'Enter your password.'; return; }
  try {
    const d = await api('/api/wallet/unlock', { method: 'POST', body: { password: p } });
    pw = p; showBalance(d); $('#locked').hidden = true; $('#open').hidden = false;
  } catch (ex) { $('#uErr').textContent = ex.message; }
};
$('#addForm').onsubmit = async e => {
  e.preventDefault(); $('#aErr').textContent = '';
  const raw = $('#amt').value.trim(), amount = Number(raw);
  if (!raw || !Number.isInteger(amount) || amount < 1 || amount > 10000) { $('#aErr').textContent = 'Enter a whole number from 1 to 10000.'; return; }
  try {
    const d = await api('/api/wallet/add-demo', { method: 'POST', body: { amount, password: pw } });
    $('#bal').textContent = money(d.balance); $('#amt').value = '';
    toast(money(amount) + ' added to your wallet.');
  } catch (ex) { $('#aErr').textContent = ex.message; }
};
$('#lockBtn').onclick = showLocked;
$('#quick').innerHTML = [100, 200, 500, 1000].map(v => `<button class="chip" type="button" data-v="${v}">+${money(v)}</button>`).join('');
document.querySelectorAll('#quick .chip').forEach(b => b.onclick = () => { $('#amt').value = b.dataset.v; $('#amt').focus(); });
