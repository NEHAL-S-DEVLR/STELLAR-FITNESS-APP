// Front-page posters — posters.js
// The club makes a poster in Canva when an offer starts. This puts that same
// picture on the front page. One shows at a time: switched on, and inside its
// dates.

(async function () {
  if (!Auth.token) { location.href = '/'; return; }
  let me;
  try { me = await api('/api/me'); }
  catch { location.href = '/'; return; }
  if (me.role !== 'admin' && !hasPermission(me, 'finance.view')) { location.href = '/profile.html'; return; }

  renderAdminNav('posters', me);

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
    setTimeout(() => el.classList.remove('show'), 8000);
  }
  function prettyDate(d) {
    if (!d) return null;
    return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function kb(bytes) { return Math.round(bytes / 1024).toLocaleString('en-IN') + ' KB'; }

  let posters = [];
  let editingId = null;
  // Set once a new file has been shrunk and is ready to upload. Null while
  // editing a poster whose image is being left alone.
  let pending = null;

  // ---------- shrink before upload ----------
  // A poster straight out of Canva or a phone is often 2–4 MB, which on
  // Indian mobile data is a visibly slow front page. It is redrawn at a sane
  // width and re-encoded here, in the browser, before anything is uploaded.
  // Redrawing also drops the file's EXIF — including, on a phone photo, the
  // GPS coordinates — and anything else riding along in the original bytes.
  const MAX_EDGE = 1600;
  const TARGET_TYPE = 'image/webp';

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file could not be read as an image')); };
      img.src = url;
    });
  }

  async function shrink(file) {
    const img = await loadImage(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d').drawImage(img, 0, 0, width, height);

    const blob = await new Promise(resolve => {
      canvas.toBlob(b => {
        // Safari used to refuse WebP from a canvas; JPEG is the fallback so an
        // upload never silently produces nothing.
        if (b && b.type === TARGET_TYPE) return resolve(b);
        canvas.toBlob(j => resolve(j), 'image/jpeg', 0.85);
      }, TARGET_TYPE, 0.85);
    });
    if (!blob) throw new Error('The image could not be prepared for upload');

    const ext = blob.type === 'image/webp' ? '.webp' : '.jpg';
    return {
      file: new File([blob], 'poster' + ext, { type: blob.type }),
      width, height,
      originalBytes: file.size,
      bytes: blob.size,
    };
  }

  document.getElementById('po-file').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    pending = null;
    if (!file) { document.getElementById('po-preview-wrap').style.display = 'none'; return; }
    if (file.size > 20 * 1024 * 1024) {
      return showError('poster-modal-error', 'That image is very large. Export it smaller from Canva and try again.');
    }
    try {
      pending = await shrink(file);
      const preview = document.getElementById('po-preview');
      preview.src = URL.createObjectURL(pending.file);
      document.getElementById('po-preview-wrap').style.display = 'block';
      document.getElementById('po-preview-note').textContent =
        pending.width + ' × ' + pending.height + ' · ' + kb(pending.bytes) +
        (pending.originalBytes > pending.bytes ? ' (down from ' + kb(pending.originalBytes) + ')' : '');
    } catch (err) {
      showError('poster-modal-error', err.message);
      document.getElementById('po-preview-wrap').style.display = 'none';
    }
  });

  async function uploadPending() {
    const fd = new FormData();
    fd.append('file', pending.file);
    const res = await fetch('/api/admin/posters/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Auth.token}` },
      body: fd,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'The upload failed');
    }
    return (await res.json()).url;
  }

  // ---------- list ----------
  async function loadPosters() {
    document.getElementById('posters-loading').style.display = 'block';
    document.getElementById('posters-grid').style.display = 'none';
    document.getElementById('posters-empty').style.display = 'none';
    try {
      posters = await api('/api/admin/posters');
      document.getElementById('posters-loading').style.display = 'none';
      if (!posters.length) { document.getElementById('posters-empty').style.display = 'block'; return; }
      document.getElementById('posters-grid').style.display = 'grid';
      renderPosters();
    } catch (e) {
      document.getElementById('posters-loading').style.display = 'none';
      showError('error-banner', 'Could not load posters: ' + e.message);
    }
  }

  function statusChip(p) {
    if (!p.is_active) return '<span class="chip">Off</span>';
    if (p.live) return '<span class="chip success">● On the front page</span>';
    const today = new Date().toISOString().slice(0, 10);
    if (p.starts_on && p.starts_on > today) return `<span class="chip primary">Starts ${esc(prettyDate(p.starts_on))}</span>`;
    return '<span class="chip">Finished</span>';
  }

  function renderPosters() {
    document.getElementById('posters-grid').innerHTML = posters.map(p => {
      const window_ = p.starts_on || p.ends_on
        ? `${p.starts_on ? esc(prettyDate(p.starts_on)) : 'Any time'} → ${p.ends_on ? esc(prettyDate(p.ends_on)) : 'no end date'}`
        : 'No dates — stays up until switched off';
      return `
      <div class="card${p.live ? '' : ' tonal'}" style="${p.live ? '' : 'opacity:0.72;'}">
        <div class="card-header">
          <h3>${esc(p.title)}</h3>
          ${statusChip(p)}
        </div>
        <img src="${esc(p.image_url)}" alt="${esc(p.alt_text || p.title)}"
             ${p.width ? `width="${p.width}"` : ''} ${p.height ? `height="${p.height}"` : ''}
             loading="lazy"
             style="width:100%; height:auto; border-radius:10px; margin-bottom:12px; background:var(--md-surface-container);" />
        <div class="body" style="font-size:12px; display:flex; align-items:center; gap:6px; margin-bottom:12px;">
          <span class="material-symbols-rounded" style="font-size:16px;">event</span>${window_}
        </div>
        ${p.cta_label ? `<div class="body" style="font-size:12px; margin-bottom:12px;">Button: “${esc(p.cta_label)}” → ${esc(p.cta_href || '/enquiry')}</div>` : ''}
        <div class="flex gap" style="flex-wrap:wrap;">
          <button class="btn btn-tonal sm" data-edit="${p.id}"><span class="material-symbols-rounded">edit</span>Edit</button>
          <button class="btn btn-text sm" data-toggle="${p.id}">${p.is_active ? 'Take it down' : 'Put it up'}</button>
          <button class="btn btn-text sm" data-del="${p.id}" style="color:var(--md-error);">Delete</button>
        </div>
      </div>`;
    }).join('');

    const grid = document.getElementById('posters-grid');
    grid.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openEdit(+b.dataset.edit)));
    grid.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => toggle(+b.dataset.toggle)));
    grid.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => remove(+b.dataset.del)));
  }

  async function toggle(id) {
    const p = posters.find(x => x.id === id);
    if (!p) return;
    try {
      await api('/api/admin/posters/' + id, { method: 'PATCH', body: { is_active: !p.is_active } });
      await loadPosters();
    } catch (e) { showError('error-banner', 'Could not change it: ' + e.message); }
  }

  async function remove(id) {
    const p = posters.find(x => x.id === id);
    if (!p) return;
    if (!confirm(`Delete “${p.title}”? The image goes with it and cannot be got back — take it down instead if you may use it again.`)) return;
    try {
      await api('/api/admin/posters/' + id, { method: 'DELETE' });
      await loadPosters();
    } catch (e) { showError('error-banner', 'Could not delete it: ' + e.message); }
  }

  // ---------- modal ----------
  function reset() {
    editingId = null;
    pending = null;
    document.getElementById('poster-modal-title').textContent = 'New Poster';
    document.getElementById('po-title').value = '';
    document.getElementById('po-alt').value = '';
    document.getElementById('po-cta-label').value = '';
    document.getElementById('po-cta-href').value = '/enquiry';
    document.getElementById('po-starts').value = todayISO();
    document.getElementById('po-ends').value = '';
    document.getElementById('po-active').checked = true;
    document.getElementById('po-file').value = '';
    document.getElementById('po-preview-wrap').style.display = 'none';
  }

  document.getElementById('new-poster-btn').addEventListener('click', () => { reset(); openModal('poster-modal'); });

  function openEdit(id) {
    const p = posters.find(x => x.id === id);
    if (!p) return;
    reset();
    editingId = id;
    document.getElementById('poster-modal-title').textContent = 'Edit Poster';
    document.getElementById('po-title').value = p.title || '';
    document.getElementById('po-alt').value = p.alt_text || '';
    document.getElementById('po-cta-label').value = p.cta_label || '';
    document.getElementById('po-cta-href').value = p.cta_href || '/enquiry';
    document.getElementById('po-starts').value = p.starts_on || '';
    document.getElementById('po-ends').value = p.ends_on || '';
    document.getElementById('po-active').checked = !!p.is_active;
    document.getElementById('po-preview').src = p.image_url;
    document.getElementById('po-preview-wrap').style.display = 'block';
    document.getElementById('po-preview-note').textContent = 'The poster on the site now. Choose a file to replace it.';
    openModal('poster-modal');
  }

  document.getElementById('poster-save-btn').addEventListener('click', async () => {
    const title = document.getElementById('po-title').value.trim();
    const starts = document.getElementById('po-starts').value || null;
    const ends = document.getElementById('po-ends').value || null;
    const ctaLabel = document.getElementById('po-cta-label').value.trim();
    const ctaHref = document.getElementById('po-cta-href').value.trim();

    if (!title) return showError('poster-modal-error', 'Give the poster a name.');
    if (!editingId && !pending) return showError('poster-modal-error', 'Choose the poster image.');
    if (ctaLabel && !ctaHref) return showError('poster-modal-error', 'The button needs somewhere to go — /enquiry is the usual one.');
    if (starts && ends && ends < starts) return showError('poster-modal-error', 'The end date is before the start date.');

    const btn = document.getElementById('poster-save-btn');
    btn.disabled = true;
    try {
      const payload = {
        title,
        alt_text: document.getElementById('po-alt').value.trim() || null,
        cta_label: ctaLabel || null,
        cta_href: ctaHref || null,
        starts_on: starts,
        ends_on: ends,
        is_active: document.getElementById('po-active').checked,
      };
      if (pending) {
        payload.image_url = await uploadPending();
        payload.width = pending.width;
        payload.height = pending.height;
      }
      if (editingId) await api('/api/admin/posters/' + editingId, { method: 'PATCH', body: payload });
      else await api('/api/admin/posters', { method: 'POST', body: payload });
      closeModal('poster-modal');
      await loadPosters();
    } catch (e) {
      showError('poster-modal-error', 'Could not save it: ' + e.message);
    } finally { btn.disabled = false; }
  });

  await loadPosters();
})();
