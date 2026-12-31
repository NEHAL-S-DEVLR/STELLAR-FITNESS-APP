#!/usr/bin/env node
/**
 * Load the club's old Google Sheet into the admin database.
 *
 * The sheet is the gym's own record of every membership and personal-training
 * sale since 2022. This reads the JSON produced by extract.py and writes it as
 * members, admissions, payments, PT assignments and enquiries.
 *
 * It is safe to run twice: every row carries a key derived from its own
 * contents, and a row whose key is already in the database is skipped.
 *
 *   node scripts/import-sheet.js --data <dir>                      dry run
 *   node scripts/import-sheet.js --data <dir> --commit             writes
 *   node scripts/import-sheet.js --data <dir> --undo --commit      takes it back out
 *
 * A dry run does the whole import inside a transaction and rolls it back, so
 * the numbers it prints are what a real run would do, not an estimate.
 *
 * Everything is done in batches. One round trip per row would be ~12,000 of
 * them, which is a minute against a local database and the best part of an
 * hour against a managed one on another continent.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const args = process.argv.slice(2);
const argOf = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const DATA   = argOf('--data');
const COMMIT = args.includes('--commit');
const LEADS  = !args.includes('--no-leads');
const UNDO   = args.includes('--undo');
if (!DATA) { console.error('usage: import-sheet.js --data <dir> [--commit] [--undo] [--no-leads]'); process.exit(1); }

// The sentence every imported enquiry starts with, and what --undo matches on.
const MARK = "From the club's old member database.";
// Carried in the remarks of every imported PT row, for the same reason.
const PT_MARK = "From the club's sheet, PT row";

const read = n => JSON.parse(fs.readFileSync(path.join(DATA, n), 'utf8'));

// Same precedence as server.js: a connection string wins over the DB_* pieces.
const CONNECTION_STRING = process.env.POSTGRES_URL || process.env.DATABASE_URL || null;
const cleanPgUrl = u => u.replace(/[?&]sslmode=[^&]*/g, m => (m[0] === '?' ? '?' : '')).replace(/\?$/, '');
const pool = new Pool(CONNECTION_STRING
  ? { connectionString: cleanPgUrl(CONNECTION_STRING), ssl: { rejectUnauthorized: false } }
  : { host: process.env.DB_HOST, port: process.env.DB_PORT,
      user: process.env.DB_USER, password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME });

// Which database this is about to touch, named out loud. Writing a couple of
// thousand members into the wrong one would be a bad afternoon, so anything
// that is not plainly local has to be asked for by name.
const target = CONNECTION_STRING
  ? (() => { const u = new URL(CONNECTION_STRING); return { host: u.hostname, db: u.pathname.slice(1) }; })()
  : { host: process.env.DB_HOST || 'localhost', db: process.env.DB_NAME };
const isLocal = /^(localhost|127\.0\.0\.1|::1)$/.test(target.host);
console.log(`database: ${target.db} on ${target.host}${isLocal ? '' : '   <- NOT local'}`);
if (!isLocal && COMMIT && !args.includes('--yes-production')) {
  console.error('\nThis is not a local database. Add --yes-production to write to it.');
  process.exit(1);
}

// ---------------------------------------------------------------- helpers
const login = p => (p && p.length === 10 ? '91' + p : p);   // matches users_sync_phone_login()

// The sheet writes the method a dozen ways. Anything that is not clearly one
// of the admin's own methods is recorded as unrecorded rather than guessed,
// and the sheet's own wording is always kept on the payment.
const METHOD = [
  [/^(cash)$/,                        'cash'],
  [/^(card|credit|debit|swipe)/,      'card'],
  [/^(cheque|check)/,                 'cheque'],
  [/^(bank|neft|imps|rtgs|transfer)/, 'bank transfer'],
  [/(upi|g\s*pay|gpay|p\s*pay|ppay|pho\s*pay|phone\s*pe|phonepe|pay\s*tm|paytm|online|scanner|qr)/, 'upi'],
];
function method(raw) {
  const t = (raw || '').trim().toLowerCase();
  if (!t) return 'unrecorded';
  for (const [re, out] of METHOD) if (re.test(t)) return out;
  return 'unrecorded';
}
const sessionsIn = p => { const m = /(\d+)\s*sessions?/i.exec(p || ''); return m ? Math.min(999, +m[1]) : 0; };
const titleish = s => String(s || '').replace(/\s+/g, ' ').trim();
const norm = s => titleish(s).toLowerCase();
function bestName(names) {
  const c = new Map();
  for (const n of names) c.set(n, (c.get(n) || 0) + 1);
  return [...c.entries()].sort((a, b) =>
    b[1] - a[1] || b[0].length - a[0].length || a[0].localeCompare(b[0]))[0][0];
}
// An imported account gets a passcode nobody knows. The front desk presses
// "Send login" on the member's row when they want to give them one.
const unusableHash = () => bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);

/** Insert many rows in a few round trips instead of one each. */
async function insertMany(client, { table, columns, rows, conflict = '', returning = '', chunk = 400 }) {
  const out = [];
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    const params = [];
    const tuples = slice.map(r => {
      const ph = r.map(v => { params.push(v); return '$' + params.length; });
      return '(' + ph.join(',') + ')';
    });
    const sql = `INSERT INTO ${table} (${columns.join(',')}) VALUES ${tuples.join(',')}
                 ${conflict} ${returning ? 'RETURNING ' + returning : ''}`;
    const res = await client.query(sql, params);
    if (returning) out.push(...res.rows);
  }
  return out;
}

// ------------------------------------------------------------------- undo
// Everything this script writes is marked, so it can all be taken out again.
async function undo(client) {
  const out = {};
  const del = async (label, sql, params = []) => { out[label] = (await client.query(sql, params)).rowCount; };
  await del('payments',       "DELETE FROM payments WHERE reference LIKE 'SH-%'");
  await del('admissions',     "DELETE FROM admissions WHERE receipt_number LIKE 'SH-%'");
  await del('pt assignments', 'DELETE FROM pt_assignments WHERE remarks LIKE $1', [PT_MARK + '%']);
  await del('enquiries',      'DELETE FROM leads WHERE message LIKE $1', [MARK + '%']);

  let ids = [];
  try { ids = JSON.parse(fs.readFileSync(path.join(DATA, 'import-report.json'), 'utf8')).createdUserIds || []; } catch {}
  if (ids.length) {
    // Only people who still have nothing of their own: if the front desk has
    // since taken a payment or booked them in, the account stays.
    const r = await client.query(`
      DELETE FROM users u
      WHERE u.id = ANY($1::int[]) AND u.role = 'member' AND u.email IS NULL
        AND NOT EXISTS (SELECT 1 FROM payments       p WHERE p.user_id = u.id)
        AND NOT EXISTS (SELECT 1 FROM admissions     a WHERE a.user_id = u.id)
        AND NOT EXISTS (SELECT 1 FROM pt_assignments t WHERE t.user_id = u.id)
        AND NOT EXISTS (SELECT 1 FROM attendance     x WHERE x.user_id = u.id)`, [ids]);
    out['people'] = r.rowCount;
    out['people kept (they have history of their own now)'] = ids.length - r.rowCount;
  }
  return out;
}

// ------------------------------------------------------------------- main
(async () => {
  const client = await pool.connect();
  const t0 = Date.now();
  const since = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';

  if (UNDO) {
    try {
      await client.query('BEGIN');
      const out = await undo(client);
      await client.query(COMMIT ? 'COMMIT' : 'ROLLBACK');
      console.log(COMMIT ? '\n=== REMOVED ===' : '\n=== DRY RUN — nothing was removed ===');
      for (const [k, v] of Object.entries(out)) console.log(`  ${String(v).padStart(6)}  ${k}`);
    } catch (e) {
      await client.query('ROLLBACK');
      console.error('\nundo failed, nothing was removed:\n', e.message);
      process.exitCode = 1;
    } finally { client.release(); await pool.end(); }
    return;
  }

  const memberships = read('memberships.json');
  const pt          = read('pt.json');
  const leads       = LEADS ? read('leads.json') : [];
  const report = {
    people: { created: 0, matchedExisting: 0 },
    admissions: { inserted: 0, alreadyThere: 0 },
    payments: { inserted: 0, skippedZero: 0 },
    ptAssignments: { inserted: 0, alreadyThere: 0 },
    leads: { inserted: 0, alreadyThere: 0 },
    unmatchedNameOnly: [], unmatchedStaff: [], createdUserIds: [],
  };

  try {
    await client.query('BEGIN');

    // ---- 1. everyone the sheet knows, keyed by phone number --------------
    // A couple's or a family's membership is one row: the names joined by &
    // + or /, and the numbers run together in one cell. When the two line up,
    // each person gets their own name rather than both being filed under
    // "Rakshith + Nishith".
    const splitNames = (name, n) => {
      if (n < 2) return null;
      const parts = String(name).split(/\s*(?:&|\+|\/|,|\band\b)\s*/i).map(s => s.trim()).filter(Boolean);
      return parts.length === n ? parts : null;
    };
    const byPhone = new Map();
    for (const r of [...memberships, ...pt]) {
      const parts = splitNames(r.name, r.phones.length);
      r.phones.forEach((p, i) => {
        if (!byPhone.has(p)) byPhone.set(p, { names: [], rows: [] });
        const e = byPhone.get(p);
        e.names.push(parts ? parts[i] : r.name);
        e.rows.push(r);
      });
    }
    const phones = [...byPhone.keys()];

    // ---- 2. who is already on the system ---------------------------------
    const userIdByPhone = new Map();
    for (const row of (await client.query(
          'SELECT id, phone_login FROM users WHERE phone_login = ANY($1::text[])',
          [phones.map(login)])).rows) {
      const bare = row.phone_login.replace(/^91/, '');
      userIdByPhone.set(bare, row.id);
      report.people.matchedExisting++;
    }
    console.log(`[${since()}] ${phones.length} people in the sheet, ${report.people.matchedExisting} already on the system`);

    // ---- 3. create the rest ---------------------------------------------
    const toCreate = phones.filter(p => !userIdByPhone.has(p));
    const userRows = toCreate.map(phone => {
      const e = byPhone.get(phone);
      const ms = e.rows.filter(r => r.kind === 'membership')
                       .sort((a, b) => (a.txn_date || '').localeCompare(b.txn_date || ''));
      const latest = ms[ms.length - 1] || e.rows[e.rows.length - 1];
      const joined = e.rows.map(r => r.txn_date).filter(Boolean).sort()[0] || latest.txn_date;
      return [bestName(e.names.map(titleish)), unusableHash(), 'member', joined, phone,
              latest.package || null, latest.start || null, latest.end || null];
    });
    console.log(`[${since()}] hashed ${userRows.length} passcodes`);
    const created = await insertMany(client, {
      table: 'users',
      columns: ['name', 'password_hash', 'role', 'joined', 'phone',
                'subscription_plan', 'subscription_start', 'subscription_expiry'],
      rows: userRows, returning: 'id, phone', chunk: 300,
    });
    for (const r of created) { userIdByPhone.set(r.phone, r.id); report.createdUserIds.push(r.id); }
    report.people.created = created.length;
    console.log(`[${since()}] created ${created.length} people`);

    // ---- 4. the staff name on each row -----------------------------------
    // "DONE BY" is who sold it. Matching it to a real account is what puts the
    // sale on that trainer's revenue and commission. Only an exact match
    // counts: crediting the wrong person's commission on a guess would be
    // worse than leaving it blank, so anything unmatched is reported instead.
    const honorific = s => String(s || '').replace(/\b(sir|madam|mam|ma'am)\b/gi, '').replace(/\s+/g, ' ').trim();
    const staffByName = new Map();
    for (const r of (await client.query("SELECT id, name FROM users WHERE role <> 'member'")).rows) {
      staffByName.set(norm(honorific(r.name)), r);
    }
    const unmatchedStaff = new Map();
    const staffOf = raw => {
      const t = norm(honorific(raw));
      if (!t) return null;
      const hit = staffByName.get(t);
      if (hit) return hit;
      unmatchedStaff.set(raw, (unmatchedStaff.get(raw) || 0) + 1);
      return null;
    };

    // rows whose only identity is a name: attach them only when exactly one
    // person in the sheet carries that name
    const nameIndex = new Map();
    for (const [phone, e] of byPhone) {
      for (const n of new Set(e.names.map(norm))) {
        if (!nameIndex.has(n)) nameIndex.set(n, new Set());
        nameIndex.get(n).add(phone);
      }
    }
    const resolve = r => {
      if (r.phone) return r.phone;
      const hit = nameIndex.get(norm(r.name));
      return hit && hit.size === 1 ? [...hit][0] : null;
    };

    // ---- 5. memberships --------------------------------------------------
    const ordered = [...memberships].sort((a, b) => (a.txn_date || '').localeCompare(b.txn_date || ''));
    const already = new Set((await client.query(
      'SELECT receipt_number FROM admissions WHERE receipt_number = ANY($1::text[])',
      [ordered.map(r => r.k)])).rows.map(r => r.receipt_number));

    const seenFirst = new Set();
    const admissionRows = [], paymentRows = [], usedKeys = new Set();
    for (const r of ordered) {
      const phone = resolve(r);
      if (!phone) { report.unmatchedNameOnly.push({ tab: 'membership', row: r.row, name: r.name }); continue; }
      const type = seenFirst.has(phone) ? 'renewal' : 'new';
      seenFirst.add(phone);
      if (already.has(r.k) || usedKeys.has(r.k)) { report.admissions.alreadyThere++; continue; }
      usedKeys.add(r.k);
      const uid = userIdByPhone.get(phone);
      const who = staffOf(r.done_by);
      const m = method(r.mode);
      const joint = r.phones.length > 1 ? ` Joint membership with ${r.phones.slice(1).join(', ')}.` : '';
      const remarks = [r.remarks, `From the club's sheet, row ${r.row}.${joint}`].filter(Boolean).join(' — ');
      admissionRows.push([uid, r.txn_date, r.k, type, r.package || 'Membership',
        r.paid + (r.balance || 0), who ? who.id : null, r.done_by || null, m,
        r.paid, 0, r.balance || 0, r.start || r.txn_date,
        r.end || r.start || r.txn_date, remarks, who ? who.id : null, r.done_by || null]);
      if (r.paid > 0) {
        // plan_name is anything but 'PT Package': that exact string is how the
        // dashboard tells gym revenue from personal-training revenue.
        paymentRows.push([uid, r.package || 'Membership', r.paid, r.txn_date, m, r.k, 'paid',
          `From the club's sheet${r.mode ? ` — written there as "${r.mode}"` : ''}`,
          who ? who.id : null, r.done_by || null, null]);
      } else {
        report.payments.skippedZero++;
      }
    }
    const ins = await insertMany(client, {
      table: 'admissions',
      columns: ['user_id','admission_date','receipt_number','type','plan_name','plan_price',
                'trainer_id','trainer_name','payment_mode','paid_amount','discount','balance',
                'start_date','end_date','remarks','recorded_by','recorded_by_name'],
      rows: admissionRows, conflict: 'ON CONFLICT (receipt_number) DO NOTHING',
      returning: 'receipt_number', chunk: 300,
    });
    report.admissions.inserted = ins.length;
    report.admissions.alreadyThere += admissionRows.length - ins.length;
    console.log(`[${since()}] ${ins.length} admissions`);

    // ---- 6. personal training -------------------------------------------
    const ptAlready = new Set();
    for (const row of (await client.query(
          'SELECT remarks FROM pt_assignments WHERE remarks LIKE $1', [PT_MARK + '%'])).rows) {
      const m = /\b(SH-[0-9A-F]{12})\b/.exec(row.remarks || '');
      if (m) ptAlready.add(m[1]);
    }
    const today = new Date().toISOString().slice(0, 10);
    const ptRows = [], ptMeta = [], ptSeen = new Set();
    for (const r of pt) {
      const phone = resolve(r);
      if (!phone) { report.unmatchedNameOnly.push({ tab: 'PT', row: r.row, name: r.name }); continue; }
      if (ptAlready.has(r.k) || ptSeen.has(r.k)) { report.ptAssignments.alreadyThere++; continue; }
      ptSeen.add(r.k);
      const uid = userIdByPhone.get(phone);
      const coach = staffOf(r.done_by);
      ptRows.push([uid, coach ? coach.id : null, r.done_by || null, r.package,
        sessionsIn(r.package), 0, r.paid, r.start || r.txn_date, r.end || null,
        r.end && r.end < today ? 'completed' : 'active',
        `${PT_MARK} ${r.row}. ${r.k}`, coach ? coach.id : null, r.done_by || null]);
      ptMeta.push({ r, uid, coach });
    }
    const ptIns = await insertMany(client, {
      table: 'pt_assignments',
      columns: ['user_id','trainer_id','trainer_name','package_name','sessions_total','sessions_used',
                'price_paid','start_date','end_date','status','remarks','recorded_by','recorded_by_name'],
      rows: ptRows, returning: 'id, remarks', chunk: 300,
    });
    report.ptAssignments.inserted = ptIns.length;
    const idByKey = new Map();
    for (const row of ptIns) {
      const m = /\b(SH-[0-9A-F]{12})\b/.exec(row.remarks || '');
      if (m) idByKey.set(m[1], row.id);
    }
    for (const { r, uid, coach } of ptMeta) {
      if (r.paid <= 0) { report.payments.skippedZero++; continue; }
      paymentRows.push([uid, 'PT Package', r.paid, r.txn_date, method(r.mode), r.k, 'paid',
        `PT: ${r.package} — from the club's sheet`, coach ? coach.id : null, r.done_by || null,
        idByKey.get(r.k) || null]);
    }
    console.log(`[${since()}] ${ptIns.length} PT assignments`);

    // ---- 7. the money ----------------------------------------------------
    const payAlready = new Set((await client.query(
      'SELECT reference FROM payments WHERE reference = ANY($1::text[])',
      [paymentRows.map(p => p[5])])).rows.map(r => r.reference));
    const fresh = paymentRows.filter(p => !payAlready.has(p[5]));
    await insertMany(client, {
      table: 'payments',
      columns: ['user_id','plan_name','amount','payment_date','method','reference','status',
                'notes','recorded_by','recorded_by_name','pt_assignment_id'],
      rows: fresh, chunk: 400,
    });
    report.payments.inserted = fresh.length;
    console.log(`[${since()}] ${fresh.length} payments`);

    // ---- 8. the old member list -----------------------------------------
    // The desk's own shorthand. A refusal is checked first: "no plans to join"
    // is a no, and reading it as a join would turn every one of them into a
    // won customer on the enquiries board.
    const STATUS = t => {
      const s = String(t || '').toLowerCase().trim();
      if (!s) return 'new';
      if (/\b(no|not|never|cant|can'?t|cannot|won'?t)\b[^.]{0,24}\b(int(e)?rest|plan|join|come)/.test(s)
          || /not\s*int|nt\s*int|dec?lin|refus|abroad|shifted|moved|not\s*exist/.test(s)) return 'cancelled';
      if (/\b(joined|converted|admitted|renewed)\b/.test(s)) return 'completed';
      // Anything else written against the name means somebody rang them, so
      // the board should not show them as still waiting for a first call.
      return 'contacted';
    };
    if (leads.length) {
      const have = new Set((await client.query(
        'SELECT phone, lower(name) AS n FROM leads WHERE phone = ANY($1::text[])',
        [leads.map(l => l.phone)])).rows.map(r => r.phone + '|' + r.n));
      const seen = new Set(), leadRows = [];
      for (const l of leads) {
        const sig = l.phone + '|' + l.name.toLowerCase();
        if (have.has(sig) || seen.has(sig)) { report.leads.alreadyThere++; continue; }
        seen.add(sig);
        const bits = [MARK,
          l.expired ? `Their membership ran out on ${l.expired}.` : '',
          l.status_raw ? `When the desk rang them they were noted as "${l.status_raw}"` +
                         (l.called ? ` on ${l.called}.` : '.') : ''].filter(Boolean);
        leadRows.push(['contact', l.name, l.phone, l.interest || null, bits.join(' '),
                       STATUS(l.status_raw), l.called || l.expired || null]);
      }
      await insertMany(client, {
        table: 'leads',
        columns: ['source','name','phone','goal','message','status','created_at'],
        rows: leadRows, chunk: 400,
      });
      report.leads.inserted = leadRows.length;
      console.log(`[${since()}] ${leadRows.length} enquiries`);
    }

    await client.query(COMMIT ? 'COMMIT' : 'ROLLBACK');

    // ------------------------------------------------------------- report
    const n = v => String(v).padStart(6);
    console.log(COMMIT ? '\n=== WRITTEN ===' : '\n=== DRY RUN — nothing was saved ===');
    console.log(`people    created ${n(report.people.created)}   already on the system ${n(report.people.matchedExisting)}`);
    console.log(`admissions added  ${n(report.admissions.inserted)}   already imported     ${n(report.admissions.alreadyThere)}`);
    console.log(`payments  added   ${n(report.payments.inserted)}   rows with no money   ${n(report.payments.skippedZero)}`);
    console.log(`PT        added   ${n(report.ptAssignments.inserted)}   already imported     ${n(report.ptAssignments.alreadyThere)}`);
    console.log(`enquiries added   ${n(report.leads.inserted)}   already imported     ${n(report.leads.alreadyThere)}`);
    console.log(`\nrows that name a person the sheet never gave a number: ${report.unmatchedNameOnly.length}`);
    for (const u of report.unmatchedNameOnly.slice(0, 8)) console.log(`   ${u.tab} row ${u.row}: ${u.name}`);
    if (report.unmatchedNameOnly.length > 8) console.log(`   ... and ${report.unmatchedNameOnly.length - 8} more`);

    const staffList = [...unmatchedStaff.entries()].sort((a, b) => b[1] - a[1]);
    report.unmatchedStaff = staffList;
    console.log(`\nnames in "done by" with no account, so their sales carry no commission: ${staffList.length}`);
    for (const [s, c] of staffList.slice(0, 12)) console.log(`   ${String(c).padStart(5)}  ${s}`);
    if (staffList.length > 12) console.log(`   ... and ${staffList.length - 12} more`);
    console.log(`\ntook ${since()}`);

    // The list of people this created is how --undo knows what to take back
    // out, so a later run must add to it, never replace it.
    if (COMMIT) {
      const rp = path.join(DATA, 'import-report.json');
      let previous = [];
      try { previous = JSON.parse(fs.readFileSync(rp, 'utf8')).createdUserIds || []; } catch {}
      report.createdUserIds = [...new Set([...previous, ...report.createdUserIds])];
      fs.writeFileSync(rp, JSON.stringify(report, null, 1));
    }
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('\nimport failed, nothing was saved:\n', e.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
