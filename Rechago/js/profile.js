(async () => {
  try {
    const u = (await api('/api/account/' + session.user.id)).user;
    $('#aid').textContent = u.id; $('#name').value = u.displayName;
  } catch (e) { $('#err').textContent = e.message; }
})();
$('#form').onsubmit = async e => {
  e.preventDefault(); $('#err').textContent = '';
  const displayName = $('#name').value.trim();
  if (displayName.length < 2 || displayName.length > 30) { $('#err').textContent = 'Display name must be 2 to 30 characters.'; return; }
  try {
    const d = await api('/api/profile', { method: 'POST', body: { displayName } });
    session.setUser(d.user); $('#name').value = d.user.displayName; toast('Profile saved.');
  } catch (ex) { $('#err').textContent = ex.message; }
};
