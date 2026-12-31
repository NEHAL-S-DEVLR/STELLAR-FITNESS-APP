"""Read the gym's workbook and write clean JSON for the importer.

Nothing here touches a database. Rows that cannot be read honestly are set
aside in problems.json rather than guessed at.
"""
import sys, os, json, re, hashlib, datetime, collections
import openpyxl
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sheet_pt_reader as R

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
wb = openpyxl.load_workbook(SRC, read_only=True, data_only=True)

problems = []
def flag(tab, row, why, detail=""):
    problems.append({"tab": tab.strip() or "(main)", "row": row, "why": why, "detail": str(detail)[:140]})

def iso(t, lo=2015, hi=2028):
    t = (t or "").strip()
    if not t: return None
    if R.ISO.match(t):
        return t[:10] if lo <= int(t[:4]) <= hi else None
    m = re.match(r'^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$', t)
    if m:
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if not (lo <= y <= hi): return None
        try: datetime.date(y, mo, d)
        except ValueError: return None
        return "%04d-%02d-%02d" % (y, mo, d)
    return None

def split_phones(t):
    """One cell can hold several numbers run together — the gym writes a
    couple's or a family's membership that way."""
    d = R.digits(t)
    if not d: return [], "missing"
    if len(d) == 12 and d.startswith('91'): d = d[2:]
    elif len(d) == 11 and d.startswith('0'): d = d[1:]
    if len(d) >= 10 and len(d) % 10 == 0:
        parts = [d[i:i+10] for i in range(0, len(d), 10)]
        if all(p[0] in '6789' for p in parts): return parts, None
        return [], "does not look like an Indian mobile"
    return [], "%d digits" % len(d)

def money(t):
    t = (t or "").replace(',', '').replace('\u20b9', '').strip()
    if not t: return 0.0, "blank"
    try: f = float(t)
    except ValueError: return None, repr(t)
    return (round(f, 2), None) if f >= 0 else (None, repr(t))

def key(*parts):
    return "SH-" + hashlib.sha1("|".join(str(p) for p in parts).encode()).hexdigest()[:12].upper()

def clean_name(t):
    t = re.sub(r'\s+', ' ', (t or '').strip())
    return t

# ------------------------------------------------------------- membership tab
MAIN = {"sl":0,"date":1,"receipt_no":2,"name":3,"done_by":5,"phone":6,"mode":7,
        "package":9,"start":10,"end":11,"paid":12,"balance":13,
        "remarks":14,"status1":15,"status2":16}

def read_memberships(tab, cmap, kind):
    out = []
    for ri, raw in enumerate(wb[tab].iter_rows(values_only=True), start=1):
        vals = R.cells(raw, 24)
        if not any(vals): continue
        j = " ".join(vals).upper()
        if "CLIENT'S NAME" in j or "SL NO" in j: continue
        if j.strip().startswith("TOTAL") or "#REF!" in j: continue
        if len([v for v in vals if v]) <= 3: continue
        g = lambda nm: vals[cmap[nm]] if cmap.get(nm) is not None and cmap[nm] < len(vals) else ""

        name = clean_name(g("name"))
        if not name:
            flag(tab, ri, "no member name"); continue
        plist, why = split_phones(g("phone"))
        if not plist and why != "missing":
            flag(tab, ri, "phone cannot be read", "%s — %s" % (name, why)); continue
        paid, bad = money(g("paid"))
        if paid is None:
            flag(tab, ri, "amount is not a number", "%s — %s" % (name, bad)); continue
        if bad == "blank": flag(tab, ri, "no amount recorded", name)
        d_txn   = iso(g("date"))
        d_start = iso(g("start")) or d_txn
        d_end   = iso(g("end"))
        if not (d_txn or d_start):
            flag(tab, ri, "no usable date", name); continue
        bal, _ = money(g("balance"))
        out.append({
            "k": key(kind, tab, g("sl"), name.lower(), plist[0] if plist else "", d_txn or d_start, paid),
            "kind": kind, "row": ri, "sl": g("sl"),
            "name": name, "phone": plist[0] if plist else None, "phones": plist,
            "txn_date": d_txn or d_start, "start": d_start, "end": d_end,
            "package": clean_name(g("package")), "paid": paid, "balance": bal or 0.0,
            "mode": clean_name(g("mode")).lower(), "done_by": clean_name(g("done_by")),
            "receipt_no": clean_name(g("receipt_no")),
            "remarks": " / ".join(x for x in [g("remarks"), g("status1"), g("status2")] if x).strip(),
        })
    return out

memberships = read_memberships('  ', MAIN, "membership")

# --------------------------------------------------------------------- PT tab
pt = []
for r in R.read(wb['PT']):
    name = clean_name(r["name"])
    if not name:
        flag('PT', r["row"], "no client name"); continue
    plist, why = split_phones(r["phone"])
    if not plist and why != "missing":
        flag('PT', r["row"], "phone cannot be read", "%s — %s" % (name, why))
    paid, bad = money(r["paid"])
    if paid is None:
        flag('PT', r["row"], "amount is not a number", "%s — %s" % (name, bad)); paid = 0.0
    elif bad == "blank":
        flag('PT', r["row"], "no amount recorded", name)
    d_txn = iso(r["date"]); d_start = iso(r["start"]) or d_txn
    if not (d_txn or d_start):
        flag('PT', r["row"], "no usable date", name); continue
    pt.append({
        "k": key("pt", r["sl"], name.lower(), plist[0] if plist else "", d_txn or d_start, paid),
        "kind": "pt", "row": r["row"], "sl": r["sl"],
        "name": name, "phone": plist[0] if plist else None, "phones": plist,
        "txn_date": d_txn or d_start, "start": d_start, "end": iso(r["end"]),
        "package": clean_name(r["package"]) or "Personal training",
        "paid": paid, "balance": 0.0,
        "mode": clean_name(r["mode"]).lower(), "done_by": clean_name(r["done_by"]),
        "receipt_no": "", "remarks": "",
    })

# --------------------------------------------------------------------- leads
leads = []
for ri, raw in enumerate(wb['old database '].iter_rows(values_only=True), start=1):
    vals = R.cells(raw, 8)
    if not any(vals): continue
    name = clean_name(vals[0])
    plist, why = split_phones(vals[3])
    if not name:
        flag('old database', ri, "no name"); continue
    if not plist:
        flag('old database', ri, "phone cannot be read", "%s — %s" % (name, why)); continue
    # Column 3 of this tab is headed "Expiry Date": it is the club's own
    # membership list from 2014-15, which the front desk has lately been
    # ringing round. Column 6 is when each person was last called.
    expired = None
    raw_exp = vals[2]
    if re.match(r'^\d{5}$', raw_exp):
        expired = (datetime.date(1899, 12, 30) + datetime.timedelta(days=int(raw_exp))).isoformat()
    else:
        expired = iso(raw_exp, 2000, 2028)
    leads.append({
        "k": key("lead", name.lower(), plist[0]),
        "row": ri, "name": name, "phone": plist[0],
        "interest": clean_name(vals[1]), "status_raw": clean_name(vals[4]),
        "expired": expired, "called": iso(vals[5]),
    })

# --------------------------------------------------------------------- staff
staff = collections.Counter()
for r in memberships + pt:
    if r["done_by"]: staff[r["done_by"]] += 1

def dump(n, o):
    json.dump(o, open(os.path.join(OUT, n), "w"), indent=1)

dump("memberships.json", memberships)
dump("pt.json", pt)
dump("leads.json", leads)
dump("staff.json", sorted(staff.items(), key=lambda kv: -kv[1]))
dump("problems.json", problems)

people = {p for r in memberships + pt for p in r["phones"]}
print("memberships : %4d rows   %4d numbers   %3d joint   %3d name-only" % (
    len(memberships), len({r["phone"] for r in memberships if r["phone"]}),
    sum(1 for r in memberships if len(r["phones"]) > 1),
    sum(1 for r in memberships if not r["phone"])))
print("personal tr : %4d rows   %4d numbers   %3d joint   %3d name-only" % (
    len(pt), len({r["phone"] for r in pt if r["phone"]}),
    sum(1 for r in pt if len(r["phones"]) > 1),
    sum(1 for r in pt if not r["phone"])))
print("leads       : %4d rows" % len(leads))
print("staff names : %4d distinct" % len(staff))
print("people (distinct phone numbers) : %d" % len(people))
print("money recorded : membership INR %s, PT INR %s" % (
    format(int(sum(r["paid"] for r in memberships)), ','),
    format(int(sum(r["paid"] for r in pt)), ',')))
print("\nrows set aside: %d" % len(problems))
for why, n in collections.Counter(p["why"] for p in problems).most_common():
    print("   %-26s %d" % (why, n))
