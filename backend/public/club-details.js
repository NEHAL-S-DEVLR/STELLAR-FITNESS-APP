// Club details — club-details.js
// Address, phone and hours as the public site shows them. Everything here is
// admin-entered text headed for a public page, so it is escaped on the way
// into the DOM and validated again by the server.

(async function () {
  if (!Auth.token) { location.href = '/'; return; }
  let me;
  try { me = await api('/api/me'); }
  catch { location.href = '/'; return; }
  if (me.role !== 'admin' && !hasPermission(me, 'finance.view')) { location.href = '/profile.html'; return; }

  renderAdminNav('club-details', me);

  document.getElementById('user-chip').innerHTML = `
    <div class="avatar admin">${initials(me.name)}</div>
    <span>${me.name}</span>
    <span class="chip primary">${me.role === 'admin' ? 'Admin' : me.role === 'trainer' ? 'Trainer' : 'Staff'}</span>
  `;

  const KEYS = ['address', 'map_url', 'phone', 'whatsapp', 'email', 'instagram', 'hours'];
  const el = k => document.getElementById('s-' + k);

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function banner(id, msg) {
    const b = document.getElementById(id);
    b.textContent = msg; b.classList.add('show');
    setTimeout(() => b.classList.remove('show'), 5000);
  }

  function renderPreview() {
    const v = {};
    KEYS.forEach(k => (v[k] = el(k).value.trim()));

    const hourRows = (v.hours || '').split('\n').map(l => l.trim()).filter(Boolean).map(line => {
      const [day, ...rest] = line.split('|');
      const time = rest.join('|').trim();
      return `<div class="site-preview-row"><span>${esc(day.trim())}</span><span>${esc(time)}</span></div>`;
    }).join('');

    const parts = [];
    if (v.address) parts.push(`<div class="site-preview-block"><h4>Address</h4><p>${esc(v.address).replace(/\n/g, '<br />')}</p></div>`);
    if (v.phone || v.email) {
      parts.push(`<div class="site-preview-block"><h4>Contact</h4><p>${[v.phone, v.email].filter(Boolean).map(esc).join('<br />')}</p></div>`);
    }
    if (v.whatsapp || v.instagram) {
      parts.push(`<div class="site-preview-block"><h4>Social</h4><p>${[
        v.whatsapp ? 'WhatsApp — ' + esc(v.whatsapp) : '',
        v.instagram ? 'Instagram — ' + esc(v.instagram) : '',
      ].filter(Boolean).join('<br />')}</p></div>`);
    }
    if (hourRows) parts.push(`<div class="site-preview-block"><h4>Hours</h4>${hourRows}</div>`);

    document.getElementById('preview').innerHTML = parts.length
      ? parts.join('')
      : '<p class="body" style="margin:0;">Nothing filled in — the website shows none of these sections.</p>';
  }

  async function load() {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('form').style.display = 'none';
    try {
      const data = await api('/api/admin/site-settings');
      KEYS.forEach(k => (el(k).value = data[k] || ''));
      document.getElementById('loading').style.display = 'none';
      document.getElementById('form').style.display = 'block';
      renderPreview();
    } catch (e) {
      document.getElementById('loading').style.display = 'none';
      banner('error-banner', 'Could not load the details: ' + e.message);
    }
  }

  KEYS.forEach(k => el(k).addEventListener('input', renderPreview));
  document.getElementById('reload-btn').addEventListener('click', load);

  document.getElementById('save-btn').addEventListener('click', async () => {
    const payload = {};
    KEYS.forEach(k => (payload[k] = el(k).value.trim() || null));
    const btn = document.getElementById('save-btn');
    btn.disabled = true;
    try {
      await api('/api/admin/site-settings', { method: 'PUT', body: payload });
      banner('ok-banner', 'Saved — the website is showing these now.');
    } catch (e) {
      banner('error-banner', 'Could not save: ' + e.message);
    } finally {
      btn.disabled = false;
    }
  });

  await load();
})();
