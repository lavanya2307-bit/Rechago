(async () => {
  try {
    const t = (await api('/api/transactions')).transactions;
    const rec = t.filter(x => x.type === 'recharge'), cr = t.filter(x => x.type === 'credit');
    $('#n').textContent = t.length;
    $('#rt').textContent = money(rec.reduce((s, x) => s + x.amount, 0));
    $('#ct').textContent = money(cr.reduce((s, x) => s + x.amount, 0));
    const by = {}; ['Bundle', 'Data', 'OTT', 'Voice', 'SMS'].forEach(c => by[c] = 0);
    rec.forEach(x => { by[x.category] = (by[x.category] || 0) + x.amount; });
    const max = Math.max(1, ...Object.values(by));
    $('#cats').innerHTML = rec.length
      ? Object.entries(by).map(([c, v]) => `<div class="bar"><span class="n">${esc(c)}</span><div class="track"><div class="fill" style="width:${v / max * 100}%"></div></div><span>${money(v)}</span></div>`).join('')
      : '<p class="muted">No recharges yet.</p>';
    $('#recent').innerHTML = t.length
      ? t.slice(0, 5).map(x => `<p>${fmtDate(x.createdAt)}: ${esc(x.description)} (${x.type === 'credit' ? '+' : '-'}${money(x.amount)})</p>`).join('')
      : '<p class="muted">No activity yet.</p>';
  } catch (e) { $('#recent').textContent = e.message; }
})();
