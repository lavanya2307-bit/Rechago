function renderPresets() {
  const cur = getTheme();
  $('#presets').innerHTML = Object.entries(PRESETS).map(([k, name]) => {
    const colors = { sky: 'linear-gradient(135deg,#0284c7,#4f46e5)', ocean: 'linear-gradient(135deg,#0891b2,#0d9488)', lavender: 'linear-gradient(135deg,#8b5cf6,#d946ef)', pink: 'linear-gradient(135deg,#ec4899,#f43f5e)', mint: 'linear-gradient(135deg,#10b981,#0ea5e9)', sunset: 'linear-gradient(135deg,#f97316,#db2777)', gold: 'linear-gradient(135deg,#eab308,#c2410c)', dark: 'linear-gradient(135deg,#38bdf8,#818cf8)' };
    return `<button class="swatch" data-k="${k}" aria-pressed="${cur.preset === k}"><i style="background:${colors[k]}"></i>${name}${cur.preset === k ? ' (active)' : ''}</button>`;
  }).join('');
  document.querySelectorAll('.swatch').forEach(b => b.onclick = () => { setTheme({ preset: b.dataset.k }); renderPresets(); toast('Theme applied.'); });
  if (cur.preset === 'custom') $('#color').value = cur.color;
}
$('#apply').onclick = () => { setTheme({ preset: 'custom', color: $('#color').value }); renderPresets(); toast('Custom colour applied.'); };
$('#reset').onclick = () => { setTheme({ preset: 'sky' }); $('#color').value = '#0369a1'; renderPresets(); toast('Reset to Sky Blue.'); };
function renderFonts() {
  const cur = localStorage.getItem('rg_font') || 'modern';
  $('#fonts').innerHTML = Object.entries(FONTS).map(([k, n]) => `<button class="chip" data-f="${k}" aria-pressed="${cur === k}">${n}</button>`).join('');
  document.querySelectorAll('#fonts .chip').forEach(b => b.onclick = () => { localStorage.setItem('rg_font', b.dataset.f); document.documentElement.dataset.font = b.dataset.f; renderFonts(); toast('Font applied.'); });
}
renderPresets(); renderFonts();
