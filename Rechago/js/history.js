let all = [];
const label = t => t.type === 'credit' ? 'Money added' : 'Recharge';
function view() {
  const q = $('#q').value.trim().toLowerCase(), ty = $('#type').value;
  return all.filter(t => (!ty || t.type === ty) && (!q || (t.description + ' ' + t.id).toLowerCase().includes(q)));
}
function render() {
  const list = view();
  if (!all.length) { $('#out').innerHTML = '<p class="muted">No transactions yet. Make a simulated recharge or add demo credits.</p>'; return; }
  if (!list.length) { $('#out').innerHTML = '<p class="muted">No transactions match your filters.</p>'; return; }
  $('#out').innerHTML = `<table><thead><tr><th>Date/time</th><th>ID</th><th>Type</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead><tbody>` +
    list.map(t => `<tr><td data-label="Date">${fmtDate(t.createdAt)}</td><td data-label="ID">${esc(t.id)}</td><td data-label="Type">${label(t)}</td>
    <td data-label="Description">${esc(t.description)}</td><td data-label="Amount">${t.type === 'credit' ? '+' : '-'}${money(t.amount)}</td><td data-label="Status"><span class="badge">Success</span></td></tr>`).join('') + '</tbody></table>';
}
function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;      // stop spreadsheet formula injection
  return '"' + s.replace(/"/g, '""') + '"';
}
$('#csv').onclick = () => {
  const list = view();
  if (!list.length) { toast('Nothing to export.', true); return; }
  const rows = [['Date', 'Transaction ID', 'Type', 'Description', 'Amount (INR)', 'Status']]
    .concat(list.map(t => [t.createdAt, t.id, label(t), t.description, t.amount, t.status]));
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rechago-demo-transactions.csv';
  document.body.appendChild(a); a.click(); a.remove();
};
$('#q').oninput = render; $('#type').onchange = render;
(async () => { try { all = (await api('/api/transactions')).transactions; render(); } catch (e) { $('#out').textContent = e.message; } })();
