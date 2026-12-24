// Passcode resets waiting to be dealt with.
//
// Someone taps "Forgotten your passcode?" on the login page and a request
// lands here. What happens next depends on how WhatsApp is set up on the
// server:
//
//   Cloud API configured — the code was already sent automatically and this
//   page should normally be empty. Anything sitting here is someone who asked
//   and did not get it.
//
//   Not configured (how it runs today) — nothing has been sent. Press Send
//   code: that mints a fresh six-digit code and opens WhatsApp with the
//   message written out, for you to press send on. Costs nothing.
//
// Codes are stored as a hash and never read back, so the button always issues
// a new one rather than showing the old.

const listEl = document.getElementById('reset-list');
const errEl  = document.getElementById('error-banner');

const esc = v => String(v ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const showError = msg => { errEl.textContent = msg; errEl.classList.add('show'); };
const clearError = () => errEl.classList.remove('show');

function minutesLeft(iso) {
  return Math.max(0, Math.round((new Date(iso) - Date.now()) / 60000));
}

async function showMode() {
  const cfg = await api('/api/config').catch(() => ({ whatsapp: { configured: false } }));
  document.getElementById('mode-text').innerHTML = cfg.whatsapp && cfg.whatsapp.configured
    ? 'WhatsApp is connected, so codes go out on their own. Anyone listed here asked for one and has not used it yet.'
    : 'WhatsApp is not connected, so codes are not sent automatically. Press <strong>Send code</strong> on a row and WhatsApp opens with the message ready — you press send. This is free. Connecting the WhatsApp Cloud API would make it automatic.';
}

async function load() {
  clearError();
  try {
    const rows = await api('/api/admin/passcode-resets');
    if (!rows.length) {
      listEl.innerHTML = `<div class="empty">
        <span class="material-symbols-rounded">check_circle</span>
        Nobody is waiting for a passcode code.
      </div>`;
      return;
    }
    listEl.innerHTML = rows.map(r => `
      <div class="notif">
        <div class="n-icon"><span class="material-symbols-rounded">lock_reset</span></div>
        <div class="n-body">
          <div class="n-title">${esc(r.name)} <span class="chip">${esc(r.role)}</span></div>
          <div class="n-text">${esc(r.phone || '—')}</div>
          <div class="n-when">Asked ${new Date(r.requestedAt).toLocaleString()} · expires in ${minutesLeft(r.expiresAt)} min</div>
        </div>
        <button class="btn btn-filled sm" data-send="${r.userId}" data-name="${esc(r.name)}">
          <span class="material-symbols-rounded">send</span>Send code
        </button>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-send]').forEach(b => {
      b.addEventListener('click', async () => {
        clearError();
        b.disabled = true;
        try {
          const r = await api(`/api/admin/passcode-resets/${b.dataset.send}/send`, { method: 'POST' });
          if (r.mode === 'api') {
            alert(`Sent. ${b.dataset.name} has the code on WhatsApp.`);
          } else {
            // Show it first: the new tab may be blocked, and this is the only
            // time the code can be read.
            alert(`Code for ${b.dataset.name}: ${r.code}\n\nGood for ${r.expiresInMinutes} minutes. WhatsApp will open with the message ready to send.`);
            window.open(r.link, '_blank', 'noopener');
          }
          load();
        } catch (e) {
          showError(e.message);
          b.disabled = false;
        }
      });
    });
  } catch (e) {
    showError(e.message);
  }
}

document.getElementById('refresh-btn').addEventListener('click', load);
showMode();
load();
