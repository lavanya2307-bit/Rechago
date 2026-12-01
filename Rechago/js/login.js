let mode = 'login';
function setMode(m) {
  mode = m;
  $('#modeLogin').setAttribute('aria-pressed', m === 'login');
  $('#modeSignup').setAttribute('aria-pressed', m === 'signup');
  $('#idBox').hidden = m === 'signup';
  $('#nameBox').hidden = m === 'login';
  $('#submitBtn').textContent = m === 'login' ? 'Login' : 'Create account';
  $('#err').textContent = '';
}
$('#modeLogin').onclick = () => setMode('login');
$('#modeSignup').onclick = () => setMode('signup');
$('#showPw').onchange = e => { $('#password').type = e.target.checked ? 'text' : 'password'; };
$('#form').onsubmit = async e => {
  e.preventDefault();
  const err = $('#err'); err.textContent = '';
  const password = $('#password').value;
  let path, body;
  if (mode === 'login') {
    const accountId = $('#accountId').value.trim();
    if (!accountId || !password) { err.textContent = 'Enter your account ID and password.'; return; }
    path = '/api/login'; body = { accountId, password };
  } else {
    const displayName = $('#displayName').value.trim();
    if (displayName.length < 2) { err.textContent = 'Display name must be at least 2 characters.'; return; }
    if (password.length < 4) { err.textContent = 'Password must be at least 4 characters.'; return; }
    path = '/api/signup'; body = { displayName, password };
  }
  const btn = $('#submitBtn'); btn.disabled = true;
  try {
    const d = await api(path, { method: 'POST', body, noRedirect: true });
    session.save(d.token, d.user);
    if (mode === 'signup') { $('#newId').textContent = d.user.id; $('#done').showModal(); $('#copyId').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(d.user.id); toast('Account ID copied.'); }; $('#goDash').onclick = () => { location.href = 'dashboard.html'; }; return; }
    location.href = 'dashboard.html';
  } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
};
