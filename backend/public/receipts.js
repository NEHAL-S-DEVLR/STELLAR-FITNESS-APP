// Receipts — receipts.js
// A receipt is a document the member keeps, so it is made once, numbered, and
// then re-sent as often as needed. Nothing here works out what to charge: the
// amounts are recalculated server-side from the plan prices, and this screen
// only shows what it expects so a mistake is visible before saving.

(async function () {
  if (!Auth.token) { location.href = '/'; return; }
  let me;
  try { me = await api('/api/me'); }
  catch { location.href = '/'; return; }
  if (me.role !== 'admin' && !hasPermission(me, 'finance.view')) { location.href = '/profile.html'; return; }

  renderAdminNav('receipts', me);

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
  function money(n) {
    return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
  function prettyDate(d) {
    if (!d) return '';
    const dt = new Date(String(d).slice(0, 10) + 'T00:00:00');
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function prettyWhen(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  }

  let receipts = [], members = [], plans = [], config = null;

  // ---------- what is and is not set up ----------
  async function loadConfig() {
    try { config = await api('/api/admin/receipts/config'); }
    catch { return; }

    const warn = document.getElementById('club-warning');
    if (config.club.missing.length) {
      const names = { address: 'address', phone: 'phone number' };
      const list = config.club.missing.map(k => names[k] || k).join(' and ');
      warn.innerHTML = `
        <span class="material-symbols-rounded">warning</span>
        <span>The club's <strong>${esc(list)}</strong> is not set, so it will not print on a receipt and
        the send buttons will refuse. Put it in <a href="/club-details.html">Club Details</a> once and
        every receipt after that carries it.</span>`;
      warn.style.display = 'flex';
    } else {
      warn.style.display = 'none';
    }

    // Emailing from the server needs a provider key. Without one the mail
    // button still works — it downloads the PDF and opens Gmail with the
    // message written out, and the file is dragged in. Said plainly here so
    // nobody waits for an email that was never going to send itself.
    const note = document.getElementById('email-note');
    note.innerHTML = config.email.configured
      ? `<span class="material-symbols-rounded" style="font-size:18px; color:var(--md-primary);">mail</span>
         <span>Email sends straight from the site, from ${esc(config.email.from)}.</span>`
      : `<span class="material-symbols-rounded" style="font-size:18px; color:var(--md-primary);">info</span>
         <span><strong>Mail</strong> downloads the PDF and opens Gmail with the message ready — attach the
         downloaded file and press send. <strong>WhatsApp</strong> opens the chat with a link to the receipt.</span>`;
    note.style.display = 'flex';
  }

  // ---------- list ----------
  async function loadReceipts() {
    document.getElementById('receipts-loading').style.display = 'block';
    document.getElementById('receipts-grid').style.display = 'none';
    document.getElementById('receipts-empty').style.display = 'none';
    try {
      receipts = await api('/api/admin/receipts');
      document.getElementById('receipts-loading').style.display = 'none';
      if (!receipts.length) { document.getElementById('receipts-empty').style.display = 'block'; return; }
      document.getElementById('receipts-grid').style.display = 'grid';
      renderReceipts();
    } catch (e) {
      document.getElementById('receipts-loading').style.display = 'none';
      showError('error-banner', 'Could not load receipts: ' + e.message);
    }
  }

  function pdfUrl(r) {
    return '/api/receipts/' + r.id + '.pdf?t=' + encodeURIComponent(r.token);
  }

  function sentChip(r) {
    if (r.status === 'void') return '<span class="chip" style="color:var(--md-error);">Cancelled</span>';
    if (!r.last_send) return '<span class="chip">Not sent yet</span>';
    const where = r.last_send.channel.startsWith('whatsapp') ? 'WhatsApp' : 'Email';
    return `<span class="chip success">Sent on ${esc(where)}</span>`;
  }

  function renderReceipts() {
    document.getElementById('receipts-grid').innerHTML = receipts.map(r => `
      <div class="card${r.status === 'void' ? ' tonal' : ''}" style="${r.status === 'void' ? 'opacity:.65;' : ''}">
        <div class="card-header">
          <h3 style="font-family:'JetBrains Mono',monospace; font-size:15px;">${esc(r.receipt_number)}</h3>
          ${sentChip(r)}
        </div>
        <div style="font-size:15px; font-weight:600;">${esc(r.member_name)}</div>
        <div class="body" style="font-size:12px; margin-bottom:10px;">
          ${esc(r.member_phone || 'no phone on file')}
        </div>
        <div class="flex between" style="margin-bottom:12px;">
          <span class="body" style="font-size:12px;">
            ${esc(prettyDate(r.issued_on))} · ${r.item_count} line${r.item_count === 1 ? '' : 's'}${r.method ? ' · ' + esc(r.method) : ''}
          </span>
          <strong style="font-size:16px;">${esc(money(r.total))}</strong>
        </div>
        <div class="flex gap" style="flex-wrap:wrap;">
          <a class="btn btn-tonal sm" href="${esc(pdfUrl(r))}" target="_blank" rel="noopener">
            <span class="material-symbols-rounded">picture_as_pdf</span>PDF
          </a>
          <button class="btn btn-tonal sm" data-mail="${r.id}" ${r.status === 'void' ? 'disabled' : ''}>
            <span class="material-symbols-rounded">mail</span>Mail
          </button>
          <button class="btn btn-tonal sm" data-wa="${r.id}" ${r.status === 'void' ? 'disabled' : ''}>
            <span class="material-symbols-rounded">chat</span>WhatsApp
          </button>
          <button class="btn btn-text sm" data-view="${r.id}">Details</button>
        </div>
      </div>`).join('');

    const grid = document.getElementById('receipts-grid');
    grid.querySelectorAll('[data-mail]').forEach(b => b.addEventListener('click', () => mail(+b.dataset.mail, b)));
    grid.querySelectorAll('[data-wa]').forEach(b => b.addEventListener('click', () => whatsapp(+b.dataset.wa, b)));
    grid.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => openDetail(+b.dataset.view)));
  }

  // ---------- sending ----------

  // Downloads the PDF, then opens Gmail with the message already written. A
  // Gmail compose link cannot carry an attachment — no mail provider allows
  // it — so the file is downloaded for dragging in. This is the one path that
  // needs no provider key and no verified domain.
  function downloadThenGmail(r) {
    const a = document.createElement('a');
    a.href = pdfUrl(r);
    a.download = 'Stellar-Receipt-' + r.receipt_number + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();

    const first = String(r.member_name || '').split(' ')[0] || 'there';
    const subject = 'Your receipt from Stellar Fitness Club (' + r.receipt_number + ')';
    const body =
      'Hi ' + first + ',\n\n' +
      'Thank you — your payment of ' + money(r.total) + ' has been received.\n\n' +
      'Your receipt ' + r.receipt_number + ' is attached.\n\n' +
      'See you at the gym.\nStellar Fitness Club';
    const url = 'https://mail.google.com/mail/?view=cm&fs=1' +
      '&to=' + encodeURIComponent(r.member_email || '') +
      '&su=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
    window.open(url, '_blank', 'noopener');
  }

  async function mail(id, btn) {
    const r = receipts.find(x => x.id === id);
    if (!r) return;
    if (config && config.club.missing.length) {
      return showError('error-banner', 'Set the club address and phone in Club Details first — a receipt without them is not much use to the member.');
    }
    if (!r.member_email) {
      return showError('error-banner', r.member_name + ' has no email address on their account. Add one on the member, or send it on WhatsApp instead.');
    }
    if (!config || !config.email.configured) { downloadThenGmail(r); return; }

    btn.disabled = true;
    try {
      const out = await api('/api/admin/receipts/' + id + '/email', { method: 'POST' });
      await loadReceipts();
      alert('Receipt ' + r.receipt_number + ' emailed to ' + out.to + '.');
    } catch (e) {
      showError('error-banner', 'Could not email it: ' + e.message);
    } finally { btn.disabled = false; }
  }

  async function whatsapp(id, btn) {
    const r = receipts.find(x => x.id === id);
    if (!r) return;
    if (config && config.club.missing.length) {
      return showError('error-banner', 'Set the club address and phone in Club Details first — a receipt without them is not much use to the member.');
    }
    if (!r.member_phone) {
      return showError('error-banner', r.member_name + ' has no phone number on their account.');
    }
    btn.disabled = true;
    try {
      const out = await api('/api/admin/receipts/' + id + '/whatsapp', { method: 'POST' });
      // No Business API configured: the server hands back a wa.me link and
      // the front desk presses send in WhatsApp itself.
      if (out.mode === 'link' && out.link) window.open(out.link, '_blank', 'noopener');
      await loadReceipts();
    } catch (e) {
      showError('error-banner', 'Could not send it: ' + e.message);
    } finally { btn.disabled = false; }
  }

  // ---------- one receipt ----------
  async function openDetail(id) {
    openModal('detail-modal');
    document.getElementById('detail-title').textContent = 'Receipt';
    document.getElementById('detail-body').innerHTML = '<div class="body">Loading…</div>';
    let d;
    try { d = await api('/api/admin/receipts/' + id); }
    catch (e) { document.getElementById('detail-body').innerHTML = `<div class="body">Could not load it: ${esc(e.message)}</div>`; return; }

    document.getElementById('detail-title').textContent = d.receipt_number;
    const lines = d.items.map(i => `
      <div class="flex between" style="padding:6px 0; border-bottom:1px solid rgba(255,255,255,.07);">
        <span>${esc(i.description)}${i.quantity > 1 ? ` <span class="body">× ${i.quantity}</span>` : ''}</span>
        <strong>${esc(money(i.line_total))}</strong>
      </div>`).join('');

    const sends = d.sends.length
      ? d.sends.map(s => `
          <div class="flex between" style="padding:5px 0; font-size:12px;">
            <span class="body">
              ${s.status === 'sent' ? '✓' : '✗'}
              ${esc(s.channel.startsWith('whatsapp') ? 'WhatsApp' : 'Email')}
              ${s.destination ? '→ ' + esc(s.destination) : ''}
              ${s.sent_by_name ? ' · by ' + esc(s.sent_by_name) : ''}
            </span>
            <span class="body">${esc(prettyWhen(s.created_at))}</span>
          </div>
          ${s.error ? `<div class="body" style="font-size:11px; color:var(--md-error); padding-bottom:6px;">${esc(s.error)}</div>` : ''}`).join('')
      : '<div class="body" style="font-size:12px;">Not sent to them yet.</div>';

    document.getElementById('detail-body').innerHTML = `
      <div style="font-size:15px; font-weight:600;">${esc(d.member_name)}</div>
      <div class="body" style="font-size:12px; margin-bottom:14px;">
        ${esc(d.member_phone || 'no phone')}${d.member_email ? ' · ' + esc(d.member_email) : ''}
        · issued ${esc(prettyDate(d.issued_on))}${d.created_by_name ? ' by ' + esc(d.created_by_name) : ''}
      </div>
      ${d.status === 'void' ? `<div class="notice-banner" style="margin-bottom:14px;"><span class="material-symbols-rounded">block</span><span>Cancelled — ${esc(d.void_reason || '')}</span></div>` : ''}
      ${lines}
      ${d.discount > 0 ? `<div class="flex between" style="padding:6px 0;"><span class="body">Discount</span><strong>− ${esc(money(d.discount))}</strong></div>` : ''}
      <div class="flex between" style="padding:10px 0; font-size:17px;"><strong>Total</strong><strong>${esc(money(d.total))}</strong></div>
      ${d.notes ? `<div class="body" style="font-size:12px; margin-bottom:12px;">Note: ${esc(d.notes)}</div>` : ''}

      <label style="font-size:12px; text-transform:uppercase; letter-spacing:.06em; color:var(--md-on-surface-variant);">What has been sent</label>
      <div style="margin:6px 0 16px;">${sends}</div>

      <div class="flex gap" style="flex-wrap:wrap;">
        <a class="btn btn-tonal sm" href="/api/receipts/${d.id}.pdf?t=${encodeURIComponent(d.token)}" target="_blank" rel="noopener">
          <span class="material-symbols-rounded">picture_as_pdf</span>Open the PDF
        </a>
        ${d.status === 'void' ? '' : `<button class="btn btn-text sm" id="detail-void" style="color:var(--md-error);">Cancel this receipt</button>`}
      </div>`;

    const voidBtn = document.getElementById('detail-void');
    if (voidBtn) voidBtn.addEventListener('click', async () => {
      const reason = prompt('Why is this receipt being cancelled? It keeps its number — the accounts cannot have a gap in the series.');
      if (!reason || !reason.trim()) return;
      try {
        await api('/api/admin/receipts/' + d.id + '/void', { method: 'POST', body: { reason: reason.trim() } });
        closeModal('detail-modal');
        await loadReceipts();
      } catch (e) { showError('detail-error', 'Could not cancel it: ' + e.message); }
    });
  }

  // ---------- new receipt ----------
  let lineSeq = 0;

  function lineHtml(n) {
    const planOpts = plans.map(p =>
      `<option value="${p.id}">${esc(p.name)} — ${esc(money(p.price))}</option>`).join('');
    return `
      <div class="card tonal" data-line="${n}" style="padding:12px; margin-bottom:8px;">
        <div class="form-row cols-2" style="margin-bottom:0;">
          <div class="field" style="margin-bottom:8px;">
            <label>What</label>
            <select data-role="kind">
              <option value="plan">A plan</option>
              <option value="custom">Something else</option>
            </select>
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label>Which plan</label>
            <select data-role="plan">${planOpts}</select>
          </div>
        </div>
        <div class="form-row cols-2" data-role="custom-row" style="display:none; margin-bottom:0;">
          <div class="field" style="margin-bottom:8px;">
            <label>Description</label>
            <input type="text" data-role="description" maxlength="200" placeholder="Member pass — annual membership" />
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label>Amount each (₹)</label>
            <input type="number" data-role="unit" min="1" step="1" placeholder="5000" />
          </div>
        </div>
        <div class="flex between" style="align-items:flex-end; gap:12px;">
          <div class="field" style="margin-bottom:0; max-width:120px;">
            <label>Quantity</label>
            <input type="number" data-role="qty" min="1" max="99" step="1" value="1" />
          </div>
          <div class="flex gap" style="align-items:center;">
            <strong data-role="line-total">₹0</strong>
            ${n > 0 ? '<button class="btn btn-text sm" data-role="remove" style="color:var(--md-error);">Remove</button>' : ''}
          </div>
        </div>
      </div>`;
  }

  function wireLine(el) {
    const kind = el.querySelector('[data-role=kind]');
    const planRow = el.querySelector('[data-role=plan]').closest('.field');
    const customRow = el.querySelector('[data-role=custom-row]');
    function applyKind() {
      const custom = kind.value === 'custom';
      planRow.style.display = custom ? 'none' : '';
      customRow.style.display = custom ? '' : 'none';
      recalc();
    }
    kind.addEventListener('change', applyKind);
    el.querySelectorAll('input, select').forEach(i => {
      i.addEventListener('input', recalc);
      i.addEventListener('change', recalc);
    });
    const rm = el.querySelector('[data-role=remove]');
    if (rm) rm.addEventListener('click', () => { el.remove(); recalc(); });
    applyKind();
  }

  function addLine() {
    const wrap = document.createElement('div');
    wrap.innerHTML = lineHtml(lineSeq++);
    const el = wrap.firstElementChild;
    document.getElementById('rc-lines').appendChild(el);
    wireLine(el);
  }

  function readLines() {
    return [...document.querySelectorAll('#rc-lines [data-line]')].map(el => {
      const kind = el.querySelector('[data-role=kind]').value;
      const qty = Math.max(1, Math.trunc(Number(el.querySelector('[data-role=qty]').value) || 1));
      if (kind === 'plan') {
        const planId = Number(el.querySelector('[data-role=plan]').value);
        const plan = plans.find(p => p.id === planId);
        return { el, quantity: qty, plan_id: planId, description: plan ? plan.name : '', unit: plan ? plan.price : 0 };
      }
      return {
        el, quantity: qty,
        description: el.querySelector('[data-role=description]').value.trim(),
        unit: Number(el.querySelector('[data-role=unit]').value) || 0,
      };
    });
  }

  function recalc() {
    const lines = readLines();
    let subtotal = 0;
    for (const l of lines) {
      const lineTotal = l.unit * l.quantity;
      subtotal += lineTotal;
      l.el.querySelector('[data-role=line-total]').textContent = money(lineTotal);
    }
    const discount = Math.max(0, Number(document.getElementById('rc-discount').value) || 0);
    document.getElementById('rc-subtotal').textContent = money(subtotal);
    document.getElementById('rc-discount-row').style.display = discount > 0 ? 'flex' : 'none';
    document.getElementById('rc-discount-shown').textContent = '− ' + money(discount);
    document.getElementById('rc-total').textContent = money(Math.max(0, subtotal - discount));
  }
  document.getElementById('rc-discount').addEventListener('input', recalc);
  document.getElementById('rc-add-line').addEventListener('click', addLine);

  // ---------- member picker ----------
  // A datalist rather than a dropdown: the club has hundreds of members and
  // typing part of a name or number is how the desk actually finds someone.
  function fillMemberList() {
    document.getElementById('rc-member-list').innerHTML = members.map(m =>
      `<option value="${esc(m.name + (m.phone ? ' · ' + m.phone : ''))}"></option>`).join('');
  }
  function chosenMember() {
    const typed = document.getElementById('rc-member-search').value.trim().toLowerCase();
    if (!typed) return null;
    return members.find(m => (m.name + (m.phone ? ' · ' + m.phone : '')).toLowerCase() === typed)
      || members.find(m => m.name.toLowerCase() === typed)
      || members.find(m => m.phone && m.phone === typed)
      || null;
  }
  document.getElementById('rc-member-search').addEventListener('input', () => {
    const m = chosenMember();
    document.getElementById('rc-member-chosen').textContent = m
      ? (m.email ? m.email : 'No email on this account — WhatsApp only')
      : '';
  });

  function startNewReceipt() {
    document.getElementById('rc-member-search').value = '';
    document.getElementById('rc-member-chosen').textContent = '';
    document.getElementById('rc-lines').innerHTML = '';
    document.getElementById('rc-method').value = '';
    document.getElementById('rc-reference').value = '';
    document.getElementById('rc-notes').value = '';
    document.getElementById('rc-discount').value = '';
    document.getElementById('rc-date').value = todayISO();
    lineSeq = 0;
    addLine();
    recalc();
    openModal('receipt-modal');
  }
  document.getElementById('new-receipt-btn').addEventListener('click', startNewReceipt);

  document.getElementById('rc-save-btn').addEventListener('click', async () => {
    const member = chosenMember();
    if (!member) return showError('receipt-modal-error', 'Pick the member from the list — start typing their name and choose the suggestion.');

    const lines = readLines();
    if (!lines.length) return showError('receipt-modal-error', 'A receipt needs at least one line.');
    for (const l of lines) {
      if (!l.plan_id && !l.description) return showError('receipt-modal-error', 'Every line needs a description.');
      if (!l.plan_id && !(l.unit > 0)) return showError('receipt-modal-error', 'Every line that is not a plan needs an amount.');
    }

    const btn = document.getElementById('rc-save-btn');
    btn.disabled = true;
    try {
      const out = await api('/api/admin/receipts', {
        method: 'POST',
        body: {
          user_id: member.id,
          issued_on: document.getElementById('rc-date').value || null,
          method: document.getElementById('rc-method').value || null,
          reference: document.getElementById('rc-reference').value.trim() || null,
          notes: document.getElementById('rc-notes').value.trim() || null,
          discount: Number(document.getElementById('rc-discount').value) || 0,
          items: lines.map(l => l.plan_id
            ? { plan_id: l.plan_id, quantity: l.quantity }
            : { description: l.description, unit_price: l.unit, quantity: l.quantity }),
        },
      });
      closeModal('receipt-modal');
      await loadReceipts();
      if (out.club_missing && out.club_missing.length) {
        showError('error-banner', 'Receipt ' + out.receipt_number + ' is made, but the club ' +
          out.club_missing.join(' and ') + ' is still blank so it will not print on it.');
      }
      openDetail(out.id);
    } catch (e) {
      showError('receipt-modal-error', 'Could not make the receipt: ' + e.message);
    } finally { btn.disabled = false; }
  });

  // ---------- go ----------
  await loadConfig();
  try {
    [members, plans] = await Promise.all([
      api('/api/admin/receipts/members'),
      api('/api/admin/plans'),
    ]);
    plans = plans.filter(p => p.is_active);
    fillMemberList();

    // Arrived from "Make a receipt" inside a member's record: open the form
    // with them already filled in, so the desk is not asked to find again
    // the person whose record they were just looking at.
    const wanted = Number(new URLSearchParams(location.search).get('member'));
    const m = wanted ? members.find(x => x.id === wanted) : null;
    if (m) {
      startNewReceipt();
      document.getElementById('rc-member-search').value = m.name + (m.phone ? ' · ' + m.phone : '');
      document.getElementById('rc-member-chosen').textContent =
        m.email ? m.email : 'No email on this account — WhatsApp only';
    }
  } catch (e) {
    showError('error-banner', 'Could not load members or plans: ' + e.message);
  }
  await loadReceipts();
})();
