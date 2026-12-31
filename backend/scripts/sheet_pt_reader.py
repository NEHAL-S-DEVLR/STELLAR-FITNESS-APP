"""The PT tab changes shape partway down: a 'Bill No' column and a 'Pt' type
column were added over the years, so a fixed column map reads 400+ rows wrong
(dates land in the amount column). Each row is therefore read relative to the
column that holds the phone number, and rows with no number inherit the shape
of the last row that had one."""
import re, datetime

def cells(r, n=20):
    out = []
    for v in r[:n]:
        if v is None: out.append("")
        elif isinstance(v, (datetime.datetime, datetime.date)): out.append(v.strftime("%Y-%m-%d"))
        elif isinstance(v, float) and v == int(v): out.append(str(int(v)))
        else: out.append(str(v).strip())
    return out

ISO = re.compile(r'^\d{4}-\d{2}-\d{2}$')
def is_date(t): return bool(ISO.match(t))
def digits(t): return re.sub(r'\D', '', t.replace('.0', ''))
def is_phone(t):
    d = digits(t)
    return len(d) == 10 and d[0] in '6789'
def is_type(t):
    t = t.strip().lower()
    return bool(t) and bool(re.match(r'^(online\s*|onilne\s*|ofline\s*|offline\s*)?pt\b', t))

def shape(vals, p):
    """Given the phone column p, work out where everything else sits."""
    done_by = p - 1
    name = p - 3 if (p - 2 >= 0 and is_type(vals[p - 2])) else p - 2
    mode = p + 1
    if p + 2 < len(vals) and is_date(vals[p + 2]):
        package, start, end, paid = None, p + 2, p + 3, p + 4
    else:
        package, start, end, paid = p + 2, p + 3, p + 4, p + 5
    return dict(name=name, done_by=done_by, mode=mode, package=package,
                start=start, end=end, paid=paid)

def read(ws):
    rows = [cells(r) for r in ws.iter_rows(values_only=True)]
    last_p = None
    out = []
    for ri, vals in enumerate(rows, start=1):
        if not any(vals): continue
        j = " ".join(vals).upper()
        if "CLIENT'S NAME" in j or "SL NO" in j: continue
        if len([v for v in vals if v]) <= 3: continue      # month banners, totals
        p = next((i for i, v in enumerate(vals) if is_phone(v)), None)
        if p is not None: last_p = p
        use = p if p is not None else last_p
        if use is None: continue
        sh = shape(vals, use)
        g = lambda i: vals[i] if i is not None and 0 <= i < len(vals) else ""
        out.append({
            "row": ri, "sl": vals[0], "date": vals[1],
            "name": g(sh["name"]), "done_by": g(sh["done_by"]),
            "phone": digits(vals[use]) if p is not None else "",
            "mode": g(sh["mode"]), "package": g(sh["package"]),
            "start": g(sh["start"]), "end": g(sh["end"]), "paid": g(sh["paid"]),
            "shape_from": "row" if p is not None else "previous row",
        })
    return out
