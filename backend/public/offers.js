// Promo-banner management — offers.js
// One offer shows on the public site at a time: whichever is active and
// inside its date window. Everything here is admin-entered text that ends up
// in a public page, so it is escaped on the way into the DOM.

(async function () {
  if (!Auth.token) { location.href = '/'; return; }
  let me;
  try { me = await api('/api/me'); }
  catch { location.href = '/'; return; }
  if (me.role !== 'admin' && !hasPermission(me, 'finance.view')) { location.href = '/profile.html'; return; }

  renderAdminNav('offers', me);

  document.getElementById('user-chip').innerHTML = `
    <div class="avatar admin">${initials(me.name)}</div>
    <span>${me.name}</span>
    <span class="chip primary">${me.role === 'admin' ? 'Admin' : me.role === 'trainer' ? 'Trainer' : 'Staff'}</span>
  `;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function showError(id, msg) {
    const el = document.getElementById(id);
    el.textContent = msg; el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 6000);
  }
  function prettyDate(d) {
    if (!d) return null;
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  let offers = [];
  let editingId = null;

  const F = {
    title: 'of-title', body: 'of-body', fine: 'of-fine',
    ctaLabel: 'of-cta-label', ctaHref: 'of-cta-href',
    starts: 'of-starts', ends: 'of-ends', active: 'of-active',
  };
  const val = k => document.getElementById(F[k]).value.trim();

  // ---------- list ----------
  async function loadOffers() {
    document.getElementById('offers-loading').style.display = 'block';
    document.getElementById('offers-grid').style.display = 'none';
    document.getElementById('offers-empty').style.display = 'none';
    try {
      offers = await api('/api/admin/offers');
      document.getElementById('offers-loading').style.display = 'none';
      if (!offers.length) { document.getElementById('offers-empty').style.display = 'block'; return; }
      document.getElementById('offers-grid').style.display = 'grid';
      renderOffers();
    } catch (e) {
      document.getElementById('offers-loading').style.display = 'none';
      showError('error-banner', 'Could not load offers: ' + e.message);
    }
  }

  function statusChip(o) {
    if (!o.is_active) return '<span class="chip">Off</span>';
    if (o.live) return '<span class="chip success">● Showing now</span>';
    const today = new Date().toISOString().slice(0, 10);
    if (o.starts_on && o.starts_on > today) return `<span class="chip primary">Starts ${esc(prettyDate(o.starts_on))}</span>`;
    return '<span class="chip">Finished</span>';
  }

  function renderOffers() {
    document.getElementById('offers-grid').innerHTML = offers.map(o => {
      const window_ = o.starts_on || o.ends_on
        ? `${o.starts_on ? esc(prettyDate(o.starts_on)) : 'Any time'} → ${o.ends_on ? esc(prettyDate(o.ends_on)) : 'no end date'}`
        : 'No dates — runs until switched off';
      return `
      <div class="card${o.live ? '' : ' tonal'}" style="${o.live ? '' : 'opacity:0.7;'}">
        <div class="card-header">
          <h3>${esc(o.title)}</h3>
          ${statusChip(o)}
        </div>
        <div style="font-size:15px; font-weight:600; margin-bottom:6px;">${esc(o.body)}</div>
        ${o.fine_print ? `<div class="body" style="font-size:12px; margin-bottom:10px;">${esc(o.fine_print)}</div>` : ''}
        <div class="body" style="font-size:12px; display:flex; align-items:center; gap:6px; margin-bottom:12px;">
          <span class="material-symbols-rounded" style="font-size:16px;">event</span>${window_}
        </div>
        ${o.cta_label ? `<div class="body" style="font-size:12px; margin-bottom:12px;">Button: “${esc(o.cta_label)}” → ${esc(o.cta_href || '/enquiry')}</div>` : ''}
        <div class="flex gap">
          <button class="btn btn-tonal sm" data-edit="${o.id}"><span class="material-symbols-rounded">edit</span>Edit</button>
          <button class="btn btn-text sm" data-toggle="${o.id}">${o.is_active ? 'Switch off' : 'Switch on'}</button>
          <button class="btn btn-text sm" data-del="${o.id}" style="color:var(--md-error);">Delete</button>
        </div>
      </div>`;
    }).join('');

    const grid = document.getElementById('offers-grid');
    grid.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openEdit(+b.dataset.edit)));
    grid.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => toggle(+b.dataset.toggle)));
    grid.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => remove(+b.dataset.del)));
  }

  async function toggle(id) {
    const o = offers.find(x => x.id === id);
    if (!o) return;
    try {
      await api(`/api/admin/offers/${id}`, { method: 'PATCH', body: { is_active: !o.is_active } });
      await loadOffers();
    } catch (e) { showError('error-banner', 'Could not change it: ' + e.message); }
  }

  async function remove(id) {
    const o = offers.find(x => x.id === id);
    if (!o) return;
    if (!confirm(`Delete “${o.title}”? This cannot be undone — switch it off instead if you may run it again.`)) return;
    try {
      await api(`/api/admin/offers/${id}`, { method: 'DELETE' });
      await loadOffers();
    } catch (e) { showError('error-banner', 'Could not delete it: ' + e.message); }
  }

  // ---------- preview ----------
  function renderPreview() {
    const title = val('title'), body = val('body'), fine = val('fine'), cta = val('ctaLabel');
    document.getElementById('offer-preview').innerHTML = `
      <div class="offer-preview-bar">
        <span class="offer-preview-text">
          ${title ? `<span class="offer-preview-title">${esc(title)}</span>` : ''}
          ${title && body ? ' — ' : ''}${esc(body)}
        </span>
        ${fine ? `<span class="offer-preview-fine">${esc(fine)}</span>` : ''}
        ${cta ? `<span class="offer-preview-cta">${esc(cta)}</span>` : ''}
      </div>`;
  }
  Object.values(F).forEach(id => {
    const el = document.getElementById(id);
    if (el && el.type !== 'checkbox' && el.type !== 'date') el.addEventListener('input', renderPreview);
  });

  // ---------- modal ----------
  function reset() {
    editingId = null;
    document.getElementById('offer-modal-title').textContent = 'New Offer';
    ['title', 'body', 'fine', 'ctaLabel'].forEach(k => (document.getElementById(F[k]).value = ''));
    document.getElementById(F.ctaHref).value = '/enquiry';
    document.getElementById(F.starts).value = new Date().toISOString().slice(0, 10);
    document.getElementById(F.ends).value = '';
    document.getElementById(F.active).checked = true;
    renderPreview();
  }

  document.getElementById('add-offer-btn').addEventListener('click', () => { reset(); openModal('offer-modal'); });

  function openEdit(id) {
    const o = offers.find(x => x.id === id);
    if (!o) return;
    editingId = id;
    document.getElementById('offer-modal-title').textContent = 'Edit Offer';
    document.getElementById(F.title).value = o.title || '';
    document.getElementById(F.body).value = o.body || '';
    document.getElementById(F.fine).value = o.fine_print || '';
    document.getElementById(F.ctaLabel).value = o.cta_label || '';
    document.getElementById(F.ctaHref).value = o.cta_href || '/enquiry';
    document.getElementById(F.starts).value = o.starts_on || '';
    document.getElementById(F.ends).value = o.ends_on || '';
    document.getElementById(F.active).checked = !!o.is_active;
    renderPreview();
    openModal('offer-modal');
  }

  document.getElementById('offer-save-btn').addEventListener('click', async () => {
    const payload = {
      title: val('title'),
      body: val('body'),
      fine_print: val('fine') || null,
      cta_label: val('ctaLabel') || null,
      cta_href: val('ctaHref') || null,
      starts_on: val('starts') || null,
      ends_on: val('ends') || null,
      is_active: document.getElementById(F.active).checked,
    };
    if (!payload.title || !payload.body)
      return showError('offer-modal-error', 'A headline and the offer line are both needed.');
    if (payload.cta_label && !payload.cta_href)
      return showError('offer-modal-error', 'The button needs somewhere to go — /enquiry is the usual one.');
    if (payload.starts_on && payload.ends_on && payload.ends_on < payload.starts_on)
      return showError('offer-modal-error', 'The end date is before the start date.');

    try {
      if (editingId) await api(`/api/admin/offers/${editingId}`, { method: 'PATCH', body: payload });
      else await api('/api/admin/offers', { method: 'POST', body: payload });
      closeModal('offer-modal');
      await loadOffers();
    } catch (e) {
      showError('offer-modal-error', 'Could not save it: ' + e.message);
    }
  });

  await loadOffers();
})();
