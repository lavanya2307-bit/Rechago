(async () => {
  try {
    const u = (await api('/api/account/' + session.user.id)).user;
    session.setUser(u);
    $('#hello').textContent = (new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening') + ', ' + u.displayName;
    $('#acct').textContent = 'Account ID: ' + u.id;
    const t = (await api('/api/transactions')).transactions;
    $('#tCount').textContent = t.length;
    $('#tTotal').textContent = money(t.filter(x => x.type === 'recharge').reduce((s, x) => s + x.amount, 0));
    $('#recent').innerHTML = t.length
      ? t.slice(0, 5).map(x => `<p><b>${esc(x.description)}</b> <span class="badge">${x.type === 'credit' ? 'Money added' : 'Recharge'}</span><br><span class="muted">${fmtDate(x.createdAt)} &middot; ${x.type === 'credit' ? '+' : '-'}${money(x.amount)}</span></p>`).join('')
      : '<p class="muted">No activity yet. Make your first recharge.</p>';
  } catch (e) { $('#recent').textContent = e.message; }
})();
