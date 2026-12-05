#!/usr/bin/env python3
"""Data-integrity stress test for data/schools. Stdlib only; reads, never writes the data.

    python3 checks/stress_test.py                 # print the check table
    python3 checks/stress_test.py --md out.md     # also write full results as markdown
    python3 checks/stress_test.py --db copy.sqlite  # point at another copy (fault injection)

Statuses: PASS, INFO (a known property worth knowing, not a defect), WARN (handle with care),
FAIL (would change a ranking or a dollar figure if ignored). Exit code is 1 if anything FAILs.
"""
import argparse
import csv
import json
import math
import re
import sqlite3
import statistics
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("--data", default=str(HERE.parent / "data" / "schools"))
ap.add_argument("--db", default=None)
ap.add_argument("--md", default=None)
args = ap.parse_args()
DATA = Path(args.data)
DB = Path(args.db) if args.db else DATA / "schools.sqlite"

con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
con.row_factory = sqlite3.Row
csv.field_size_limit(10**9)


# ---- helpers copied from dashboard/build.py (importing it would rebuild index.html)
def rows(sql, *a):
    return [dict(r) for r in con.execute(sql, a)]


def num(x):
    if x is None:
        return None
    try:
        s = str(x).replace(",", "").replace("$", "").strip()
        if s == "":
            return None
        v = float(s)
        if math.isnan(v) or math.isinf(v):
            return None
        return int(v) if v == int(v) else v
    except ValueError:
        return None


def addr_key(s):
    m = re.match(r"\s*(\d+)[-\d]*\s+([A-Za-z]+)", s or "")
    return f"{m.group(1)} {m.group(2).lower()}" if m else None


def meters(lat1, lon1, lat2, lon2):
    dy = (lat1 - lat2) * 111_320
    dx = (lon1 - lon2) * 111_320 * math.cos(math.radians(lat1))
    return math.hypot(dx, dy)


# ---- small utilities
def blank(x):
    return x is None or str(x).strip() == ""


def iso(s):
    try:
        return date.fromisoformat(str(s)[:10])
    except (ValueError, TypeError):
        return None


def spearman(xs, ys):
    def rank(v):
        order = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(order):
            j = i
            while j + 1 < len(order) and v[order[j + 1]] == v[order[i]]:
                j += 1
            for k in range(i, j + 1):
                r[order[k]] = (i + j) / 2 + 1
            i = j + 1
        return r
    if len(xs) < 3:
        return None
    rx, ry = rank(xs), rank(ys)
    mx, my = statistics.mean(rx), statistics.mean(ry)
    sx = math.sqrt(sum((a - mx) ** 2 for a in rx))
    sy = math.sqrt(sum((b - my) ** 2 for b in ry))
    if not sx or not sy:
        return None
    return sum((a - mx) * (b - my) for a, b in zip(rx, ry)) / (sx * sy)


def pct(a, b):
    return f"{100 * a / b:.1f}%" if b else "n/a"


def money(v):
    return f"${v:,.0f}"


RESULTS = []
ORDER = {"FAIL": 0, "WARN": 1, "INFO": 2, "PASS": 3}


def check(cid, title, status, detail, examples=(), cap=5):
    RESULTS.append({"id": cid, "title": title, "status": status, "detail": detail,
                    "examples": [str(e) for e in list(examples)[:cap]]})


def graded(cid, title, bad, detail, examples=(), level="FAIL"):
    """PASS when bad == 0, otherwise the given level."""
    check(cid, title, "PASS" if not bad else level, detail, examples if bad else ())


TABLES = [r[0] for r in con.execute("select name from sqlite_master where type='table' order by 1")]
COLS = {t: [r[1] for r in con.execute(f'pragma table_info("{t}")')] for t in TABLES}
CSVS = {p.stem.lower(): p for p in DATA.rglob("*.csv")}

master = rows("select * from derived_school_buildings")
B = {m["BUILDING_ID"]: m for m in master}
bids = set(B)
N = len(master)

# =====================================================================================
# A. Foundations
# =====================================================================================
mism, na_only, missing_csv, dup_hdr = [], [], [], []
NA = {"N/A", "#N/A", "NA", "n/a", "NULL", "null", "NaN", "nan", "None", "#NA", "<NA>", "-NaN", "-nan", "#N/A N/A", "1.#IND", "-1.#IND", "1.#QNAN", "-1.#QNAN"}
for t in TABLES:
    p = CSVS.get(t)
    if not p:
        missing_csv.append(t)
        continue
    with p.open(newline="", encoding="utf-8-sig", errors="replace") as f:
        rd = csv.reader(f)
        hdr = next(rd)
        crow = Counter(tuple(c.strip() for c in r) for r in rd)
    d = [h for h, c in Counter(hdr).items() if c > 1]
    if d:
        dup_hdr.append(f"{p.name}: {d} -> sqlite columns {[c for c in COLS[t] if any(c.startswith(x) for x in d)]}")
    srow = Counter(tuple("" if v is None else str(v).strip() for v in r) for r in con.execute(f'select * from "{t}"'))
    if crow != srow:
        nc, ns = sum(crow.values()), sum(srow.values())
        only_c, only_s = sum((crow - srow).values()), sum((srow - crow).values())
        ex = next(iter((crow - srow).keys()), None)
        exs = next(iter((srow - crow).keys()), None)
        diffcols = []
        if ex and exs and len(ex) == len(exs):
            diffcols = [f"{COLS[t][i]}: csv={a!r} sqlite={b!r}" for i, (a, b) in enumerate(zip(ex, exs)) if a != b][:3]
        msg = f"{t}: csv {nc} rows, sqlite {ns}; {only_c} rows differ {diffcols}"
        crow_na = Counter()
        for k, v in crow.items():
            crow_na[tuple("" if c in NA else c for c in k)] += v
        (na_only if crow_na == srow else mism).append(msg)
check("A1", "CSV and sqlite hold the same rows", "FAIL" if mism else ("WARN" if na_only else "PASS"),
      f"{len(TABLES) - len(mism) - len(na_only) - len(missing_csv)} of {len(TABLES)} tables identical row-for-row; "
      f"{len(na_only)} differ only because the sqlite loader turned the text 'N/A' / '#N/A' into blank; {len(mism)} differ in substance"
      + (f"; no CSV found for {missing_csv}" if missing_csv else ""), mism + na_only)

types = Counter(r[2] for t in TABLES for r in con.execute(f'pragma table_info("{t}")'))
check("A2", "sqlite column types", "WARN" if set(types) == {"TEXT"} else "INFO",
      f"declared types: {dict(types)}. With TEXT columns, comparisons and ORDER BY are alphabetical "
      f"('9000000' > '12000000') unless you CAST.")

dirty = []
for t in TABLES:
    n = con.execute(f'select count(*) from "{t}"').fetchone()[0]
    for c in COLS[t]:
        if re.search(r"account|zip|parcel|phone|_id$|^id$|^pid$", c.strip(), re.I):
            continue
        vals = Counter(r[0] for r in con.execute(f'select "{c}" from "{t}" where "{c}" is not null and trim("{c}")<>\'\''))
        tot = sum(vals.values())
        if tot < 20:
            continue
        badv = {v: k for v, k in vals.items() if num(v) is None}
        nb = sum(badv.values())
        if 0 < nb <= 0.10 * tot:
            top = sorted(badv.items(), key=lambda x: -x[1])[:3]
            dirty.append((nb, f"{t}.{c}: {nb} of {tot} non-numeric, e.g. {top}"))
dirty.sort(reverse=True)
graded("A3", "Numeric columns parse cleanly", len(dirty),
       f"{len(dirty)} mostly-numeric columns contain text values that a float() will choke on",
       [d[1] for d in dirty], level="WARN")
A3_ALL = [d[1] for d in dirty]

check("A4", "Duplicate column names in CSV headers", "WARN" if dup_hdr else "PASS",
      f"{len(dup_hdr)} files repeat a header name; a dict-style CSV reader silently keeps only the last one", dup_hdr)

doc_cols, cur = defaultdict(list), None
doc_rows = {}
for line in (DATA / "DATA_DICTIONARY.md").read_text().splitlines():
    if line.startswith("## "):
        cur = line[3:].strip().lower().removesuffix(".csv")
    elif cur and line.startswith("Rows:"):
        doc_rows[cur] = int(line.split(":")[1].replace(",", ""))
    elif cur and line.startswith("| ") and not line.startswith("| Column") and not line.startswith("|---"):
        doc_cols[cur].append(line.split("|")[1].strip())
dd = []
for t in TABLES:
    n = con.execute(f'select count(*) from "{t}"').fetchone()[0]
    if t not in doc_cols:
        dd.append(f"{t}: not in DATA_DICTIONARY.md")
        continue
    if doc_rows.get(t) != n:
        dd.append(f"{t}: dictionary says {doc_rows.get(t)} rows, sqlite has {n}")
    a, b = set(COLS[t]), set(doc_cols[t])
    if a != b:
        dd.append(f"{t}: {len(a - b)} undocumented columns {sorted(a - b)[:4]}, {len(b - a)} documented but absent {sorted(b - a)[:4]}")
graded("A5", "Data dictionary matches the tables", len(dd), f"{len(TABLES) - len(dd)} of {len(TABLES)} tables match on row count and column names", dd, level="WARN")

# =====================================================================================
# B. Keys and joins
# =====================================================================================
badfmt = [b for b in bids if not re.fullmatch(r"BPS-\d{3}[A-Z]?", b)]
dups = N - len(bids)
graded("B1", "BUILDING_ID is unique and well-formed in the master table", dups + len(badfmt),
       f"{N} rows, {len(bids)} distinct, format BPS-NNN[A-Z] (zero-padded; README's example 'BPS-49' would not join)", badfmt)

keyprob = []
for t, per in (("simulated_building_attributes", 1), ("simulated_building_systems", 18),
               ("simulated_cost_options", 4), ("simulated_work_orders", None)):
    cnt = Counter(r[0] for r in con.execute(f'select BUILDING_ID from "{t}"'))
    orphan = set(cnt) - bids
    miss = bids - set(cnt)
    if orphan:
        keyprob.append(f"{t}: {len(orphan)} BUILDING_IDs not in master, e.g. {sorted(orphan)[:3]}")
    if miss:
        keyprob.append(f"{t}: {len(miss)} master buildings absent, e.g. {sorted(miss)[:3]}")
    if per:
        off = {b: c for b, c in cnt.items() if c != per}
        if off:
            keyprob.append(f"{t}: {len(off)} buildings without exactly {per} rows, e.g. {sorted(off.items())[:3]}")
for t, k in (("simulated_building_systems", "SYSTEM"), ("simulated_cost_options", "OPTION")):
    d = con.execute(f'select count(*) from (select BUILDING_ID, "{k}" from "{t}" group by 1,2 having count(*)>1)').fetchone()[0]
    if d:
        keyprob.append(f"{t}: {d} duplicate (BUILDING_ID, {k}) pairs")
graded("B2", "Every SIMULATED table joins to all 141 buildings", len(keyprob),
       "attributes 1/building, systems 18/building, cost options 4/building, work orders for every building; no orphans", keyprob)

smma = {"BPS-" + r[0] for r in con.execute('select SMMA_Identifier from "public_schools_buildbps_2015-16"')}
graded("B3", "BuildBPS 2015-16 joins to the master via SMMA_Identifier", len(bids ^ smma),
       f"{len(bids & smma)} of {N} buildings match", sorted(bids ^ smma))

code_count = Counter(m["DESE_SCHOOL_CODE"] for m in master if not blank(m["DESE_SCHOOL_CODE"]))
codes = set(code_count)
nocode = [m for m in master if blank(m["DESE_SCHOOL_CODE"])]
attrs = {r["BUILDING_ID"]: r for r in rows("select * from simulated_building_attributes")}
nocode_enr = [m for m in nocode if num(m["ENROLLMENT_SY2026"])]
check("B4", "Buildings with no DESE school code", "INFO",
      f"{len(nocode)} buildings have no DESE_SCHOOL_CODE, so no enrollment history or projection; "
      f"statuses: {dict(Counter(attrs.get(m['BUILDING_ID'], {}).get('BUILDING_STATUS_SIM') for m in nocode))}",
      [f"{m['BUILDING_ID']} {m['SCHOOL_NAME_BUILDBPS']} ({attrs.get(m['BUILDING_ID'], {}).get('BUILDING_STATUS_SIM')})" for m in nocode])

shared = {c: k for c, k in code_count.items() if k > 1}
shared_ex = []
dbl = 0
for c in sorted(shared):
    ms = [m for m in master if m["DESE_SCHOOL_CODE"] == c]
    e = [num(m["ENROLLMENT_SY2026"]) or 0 for m in ms]
    dbl += sum(e) - max(e)
    shared_ex.append(f"{c} {ms[0]['DESE_SCHOOL_NAME_SY2026']}: {[m['BUILDING_ID'] for m in ms]} each carry enrollment {e}")
naive = sum(num(m["ENROLLMENT_SY2026"]) or 0 for m in master)
check("B5", "Schools that span several buildings repeat their enrollment", "FAIL" if dbl else "PASS",
      f"{len(shared)} DESE codes map to {sum(shared.values())} buildings. Summing ENROLLMENT_SY2026 over buildings gives "
      f"{naive:,}; counting each school once gives {naive - dbl:,} (over-count {dbl:,}, {pct(dbl, naive - dbl)}). "
      f"Per-building figures like students-per-building or $/student are inflated for these.", shared_ex)

hist26 = {r["org_code"]: num(r["total_cnt"]) for r in rows("select org_code,total_cnt from public_enrollment_history where sy='2026' and org_type='School'")}
hist_codes = {r[0] for r in con.execute("select distinct org_code from public_enrollment_history")}
proj_rows = rows("select * from simulated_enrollment_projection")
proj_codes = {r["DESE_SCHOOL_CODE"] for r in proj_rows}
badcode = [m for m in master if not blank(m["DESE_SCHOOL_CODE"]) and (len(m["DESE_SCHOOL_CODE"]) != 8 or m["DESE_SCHOOL_CODE"] not in hist_codes)]
check("B6", "Malformed DESE codes in the master", "WARN" if badcode else "PASS",
      f"{len(badcode)} buildings carry a DESE_SCHOOL_CODE that is not 8 digits or matches nothing in the enrollment history, so they can never join",
      [f"{m['BUILDING_ID']} {m['SCHOOL_NAME_BUILDBPS']}: {m['DESE_SCHOOL_CODE']!r}" for m in badcode])
closed = sorted(c for c in codes & hist_codes if c not in hist26)
last_sy = {r[0]: r[1] for r in con.execute("select org_code, max(cast(sy as int)) from public_enrollment_history group by 1")}
check("B10", "Buildings whose 2015 school has since closed", "INFO",
      f"{len(closed)} master codes have enrollment history but no SY2026 row (school closed or merged; last year on record shown). "
      f"These buildings have blank ENROLLMENT_SY2026 and no projection. {len(codes & proj_codes)} of {len(codes)} codes have a projection.",
      [f"{c}: {[m['BUILDING_ID'] + ' ' + m['SCHOOL_NAME_BUILDBPS'] for m in master if m['DESE_SCHOOL_CODE'] == c]} last enrolled SY{last_sy.get(c)}" for c in closed])
open_not_in_master = sorted(set(hist26) - codes)
names26 = {r["org_code"]: r["org_name"] for r in rows("select org_code,org_name from public_enrollment_history where sy='2026'")}
missing_enr = sum(hist26[c] or 0 for c in open_not_in_master)
gis = {r["SCHID"]: r for r in rows("select * from public_schools_directory")}


def building_at(g):
    """Master building at a MassGIS school location: same house number + street word, else nearest within 100 m."""
    if not g:
        return None
    k = addr_key(g["ADDRESS"])
    hit = [b for b in sorted(bids) if k and addr_key(B[b]["ADDRESS"]) == k]
    if hit:
        return hit[0]
    if num(g["LAT"]):
        d, b = min((meters(float(g["LAT"]), -abs(float(g["LON"])), float(m["LAT"]), -abs(float(m["LON"]))), b) for b, m in B.items())
        return b if d <= 100 else None
    return None


GENERIC = {"school", "elementary", "academy", "middle", "high", "upper", "lower", "pilot", "innovation", "boston", "community",
           "preparatory", "early", "learning", "center", "leadership", "education", "street"}


def name_words(x):
    return {w for w in re.findall(r"[a-z]{4,}", (x or "").lower())} - GENERIC


b7 = []
for c in open_not_in_master:
    g = gis.get(c)
    b = building_at(g)
    where = (f"at {g['ADDRESS']}" if g else "not in MassGIS directory")
    if b:
        st_ = con.execute("select BUILDING_STATUS_SIM from simulated_building_attributes where BUILDING_ID=?", (b,)).fetchone()[0]
        where += (f" = {b} '{B[b]['SCHOOL_NAME_BUILDBPS']}', which the master links to "
                  f"{B[b]['DESE_SCHOOL_NAME_SY2026'] or 'no school'} (enrollment {B[b]['ENROLLMENT_SY2026'] or 'blank'}, status '{st_}')")
    else:
        w0 = name_words(names26.get(c))
        cand = [b_ for b_ in sorted(bids) if w0 & name_words(B[b_]["SCHOOL_NAME_BUILDBPS"])]
        where += (" = no building found by address; by name, " + ", ".join(
            f"{b_} '{B[b_]['SCHOOL_NAME_BUILDBPS']}' (code {B[b_]['DESE_SCHOOL_CODE']!r}, enrollment {B[b_]['ENROLLMENT_SY2026'] or 'blank'})"
            for b_ in cand[:2])) if cand else " = no building in the master"
    b7.append(f"{c} {names26.get(c)} ({hist26[c]} students) {where}")
check("B7", "Open BPS schools attached to no building", "FAIL" if open_not_in_master else "PASS",
      f"{len(open_not_in_master)} schools with SY2026 enrollment ({missing_enr:,} students, "
      f"{pct(missing_enr, sum(v or 0 for v in hist26.values()))} of the district) are attached to none of the 141 buildings. "
      f"Where MassGIS puts the school at a master building's address, that building is shown: it is carrying the wrong school or none.", b7, cap=10)

# fuzzy joins
bkeys = {b: addr_key(m["ADDRESS"]) for b, m in B.items()}
kcount = Counter(k for k in bkeys.values() if k)
collide = {k: [b for b in bids if bkeys[b] == k] for k, c in kcount.items() if c > 1}
ecost = defaultdict(float)
for r in con.execute("select StreetAddress, sum(cast(TotalCost as real)) from public_energy_monthly_bps group by 1"):
    ecost[addr_key(r[0])] += r[1] or 0
tot_cost = sum(ecost.values())
mk = set(bkeys.values())
matched_cost = sum(v for k, v in ecost.items() if k in mk)
matched_b = sum(1 for b in bids if bkeys[b] in ecost)
check("B8", "Utility bills to buildings (address match, as the dashboard does it)", "WARN",
      f"{matched_b} of {N} buildings find bills; {pct(matched_cost, tot_cost)} of billed dollars ({money(matched_cost)} of {money(tot_cost)}) "
      f"land on a building. {len(collide)} address keys are shared by more than one building, so those buildings receive the same bills.",
      [f"{k}: {v}" for k, v in sorted(collide.items())])

CAP = {"FY24": ("public_capital_plan_fy24", "Department", "Project_Number", "Location", "Project_Title__", "Total_Budget", "Latitude", "Longitude"),
       "FY25": ("public_capital_plan_fy25", "department", "project_number", "location", "project_title", "total_budget", "latitude", "longitude"),
       "FY26": ("public_capital_plan_fy26", "department", "project_number", "location", "project_title", "total_budget", "latitude", "longitude"),
       "FY27": ("public_capital_plan_fy27", "department", "project_number", "location", "project_title", "total_budget", "latitude", "longitude")}
capj = []
cap_bps = {}
for fy, (t, dep, pn, loc, title, bud, lat, lon) in CAP.items():
    rs = rows(f'select * from "{t}" where "{dep}"=?', "Boston Public Schools")
    cap_bps[fy] = rs
    pinned = near = 0
    for r in rs:
        la, lo = num(r[lat]), num(r[lon])
        if la and lo:
            pinned += 1
            if min(meters(la, lo, float(m["LAT"]), -abs(float(m["LON"]))) for m in master) <= 120:
                near += 1
    capj.append(f"{fy}: {len(rs)} BPS rows, {pinned} with a map pin, {near} within 120 m of a master building, {len(rs) - near} unattached")
check("B9", "Capital plan rows to buildings (map pin within 120 m)", "INFO",
      "No shared key; many BPS lines are district-wide programs with no location, so budget cannot be fully allocated to buildings", capj)

# =====================================================================================
# C. Same fact, two files
# =====================================================================================
proj_actual = defaultdict(dict)
for r in proj_rows:
    proj_actual[r["DESE_SCHOOL_CODE"]].setdefault(r["GRADE_BAND"], set()).add(num(r["ACTUAL_SY2026"]))
tri, incons, sp_only = [], [], []
h26x = {r["org_code"]: r for r in rows("select * from public_enrollment_history where sy='2026' and org_type='School'")}
for c in sorted(codes):
    ms = [m for m in master if m["DESE_SCHOOL_CODE"] == c]
    me = {num(m["ENROLLMENT_SY2026"]) for m in ms}
    h = hist26.get(c)
    pa = None
    if c in proj_actual:
        if any(len(v) > 1 for v in proj_actual[c].values()):
            incons.append(c)
        pa = sum(next(iter(v)) or 0 for v in proj_actual[c].values())
    sp = num(h26x.get(c, {}).get("sp_cnt")) or 0
    vals = {"master": sorted(x for x in me if x is not None), "history": h, "projection bands": pa, "ungraded (SP)": sp}
    if len(me) > 1 or (h is not None and me != {h}) or (h is None and me != {None}) or (pa is not None and h is not None and pa + sp != h):
        tri.append(f"{c} {ms[0]['DESE_SCHOOL_NAME_SY2026']}: {vals}")
    elif pa is not None and h is not None and pa != h:
        sp_only.append(c)
graded("C1", "SY2026 enrollment agrees across master, DESE history and projection file", len(tri) + len(incons),
       f"All {len(codes) - len(tri)} of {len(codes)} school codes agree. For {len(sp_only)} schools the projection file's grade bands "
       f"sum to less than the school total, exactly by the ungraded 'SP' students, who are in no band."
       + (f" {len(incons)} codes have inconsistent ACTUAL_SY2026 within a grade band." if incons else ""), tri)

raw = {"BPS-" + r["SMMA_Identifier"]: r for r in rows('select * from "public_schools_buildbps_2015-16"')}
cmp_ = [("YEAR_BUILT", "BPS_Year_Built"), ("TOTAL_GSF", "BPS_Total_GSF"), ("MSBA_YEAR_RENOVATED", "MSBA_Year_Reno"),
        ("OVERALL_BUILDING_CONDITION_2015", "SMMA_FA_Overall_Building_Condition"),
        ("OVERALL_SITE_CONDITION_2015", "SMMA_FA_Overall_Site_Condition"), ("ENROLLMENT_2015", "DOE_Total")]
d8 = []
for mc, rc in cmp_:
    diff = []
    for b, m in B.items():
        a, r_ = m[mc], raw.get(b, {}).get(rc)
        na, nr = num(a), num(r_)
        same = (na == nr) if (na is not None or nr is not None) and not (blank(a) and blank(r_)) and (na is not None and nr is not None) else (str(a or "").strip() == str(r_ or "").strip())
        if not same:
            diff.append(f"{b}: master {a!r} vs BuildBPS {r_!r}")
    if diff:
        d8.append(f"{mc} vs {rc}: {len(diff)} differ, e.g. {diff[:3]}")
graded("C2", "Master building facts match raw BuildBPS", len(d8), f"{len(cmp_)} carried-over fields compared for {N} buildings", d8, level="WARN")

yb_missing = {b for b, m in B.items() if blank(m["YEAR_BUILT"])}
yb_flag = {b for b, a in attrs.items() if str(a["YEAR_BUILT_IS_SIMULATED"]).strip().lower() == "true"}
check("C3", "YEAR_BUILT_IS_SIMULATED flag vs missing years", "WARN" if yb_flag else "PASS",
      f"{len(yb_missing)} buildings have a blank YEAR_BUILT in the master; {len(yb_flag)} are flagged YEAR_BUILT_IS_SIMULATED "
      f"({len(yb_missing & yb_flag)} overlap). The flag says a year was simulated, but no file holds that simulated year: "
      f"age-based logic has nothing to use for these buildings.",
      [f"{b} {B[b]['SCHOOL_NAME_BUILDBPS']} (ERA={B[b]['ERA']!r})" for b in sorted(yb_missing | yb_flag)])

link = defaultdict(list)
near_code = defaultdict(list)
dist_to = {}
for b, m in B.items():
    g = gis.get(m["DESE_SCHOOL_CODE"])
    if g and num(g["LAT"]) and num(m["LAT"]) and num(m["ENROLLMENT_SY2026"]):
        d = meters(float(m["LAT"]), -abs(float(m["LON"])), float(g["LAT"]), -abs(float(g["LON"])))
        dist_to[b] = d
        if d <= 300 or addr_key(g["ADDRESS"]) == addr_key(m["ADDRESS"]):
            near_code[m["DESE_SCHOOL_CODE"]].append(b)
wrong_enr = 0
for b, d in sorted(dist_to.items(), key=lambda x: -x[1]):
    m = B[b]
    c = m["DESE_SCHOOL_CODE"]
    g = gis[c]
    if b in near_code[c]:
        continue
    shared_word = name_words(m["SCHOOL_NAME_BUILDBPS"]) & name_words(g["NAME"])
    if not near_code[c]:
        kind = "school has moved: no master building is at its current address"
    elif shared_word:
        kind = "second campus of a multi-building school (see B5)"
    else:
        kind = "building name does not match the school: wrong ID in BuildBPS, or a renamed school"
    link[kind].append(f"{b} '{m['SCHOOL_NAME_BUILDBPS']}' ({m['ADDRESS'].split(',')[0]}) carries {m['ENROLLMENT_SY2026']} students of "
                      f"{g['NAME']}, which MassGIS places {d:,.0f} m away at {g['ADDRESS']}")
    if not kind.startswith("second campus"):
        wrong_enr += num(m["ENROLLMENT_SY2026"]) or 0
nlink = sum(len(v) for k, v in link.items() if not k.startswith("second campus"))
check("C4", "Is the school the master assigns to a building actually at that building?", "FAIL" if nlink else "PASS",
      f"The master links buildings to schools through the 2015 BuildBPS DOE_ID. Checked against current MassGIS school locations, "
      f"{sum(len(v) for v in link.values())} buildings carry SY2026 enrollment for a school MassGIS places more than 300 m away: "
      f"{ {k: len(v) for k, v in link.items()} }. Leaving aside second campuses, {nlink} buildings ({wrong_enr:,} student-records) "
      f"show the enrollment, utilisation and low-income share of a school that is somewhere else.",
      [f"[{k.split(':')[0].split(' (')[0]}] {x}" for k, v in sorted(link.items()) for x in v], cap=20)

b23 = {}
for r in rows("select * from public_berdo_schools_2023"):
    b23.setdefault(str(r["Building_Address"] or "").strip().lower(), []).append(r)
f9 = [("BERDO_GROSS_FLOOR_AREA_SF_2023", "Reported_Gross_Floor_Area__Sq_F"), ("SITE_EUI_KBTU_SF_2023", "Site_EUI__Energy_Use_Intensity_"),
      ("ENERGY_STAR_SCORE_2023", "Energy_Star_Score"), ("GAS_KBTU_2023", "Natural_Gas_Usage__kBtu_"),
      ("ELECTRICITY_KBTU_2023", "Electricity_Usage__kBtu_"), ("GHG_MTCO2E_2023", "Estimated_Total_GHG_Emissions__")]
linked = [m for m in master if not blank(m["BERDO_ADDRESS"])]
nf, d9, multi = [], [], []
for m in linked:
    c = b23.get(m["BERDO_ADDRESS"].strip().lower())
    if not c:
        nf.append(f"{m['BUILDING_ID']}: BERDO_ADDRESS {m['BERDO_ADDRESS']!r} not in 2023 file")
        continue
    if len(c) > 1:
        multi.append(m["BUILDING_ID"])
    if not any(all((num(m[a]) is None and num(r[b_]) is None) or (num(m[a]) is not None and num(r[b_]) is not None and abs(num(m[a]) - num(r[b_])) <= 1e-6 * max(1, abs(num(r[b_])))) for a, b_ in f9) for r in c):
        r = c[0]
        d9.append(f"{m['BUILDING_ID']}: " + "; ".join(f"{a}={m[a]!r} vs {r[b_]!r}" for a, b_ in f9 if num(m[a]) != num(r[b_]))[:300])
graded("C5", "Master 2023 energy fields match the BERDO 2023 file", len(nf) + len(d9),
       f"{len(linked)} buildings carry BERDO fields; {len(linked) - len(nf) - len(d9)} reproduce exactly from the 2023 file", nf + d9, level="WARN")

baddr = Counter(m["BERDO_ADDRESS"].strip().lower() for m in linked)
bshare = {a: [m["BUILDING_ID"] for m in linked if m["BERDO_ADDRESS"].strip().lower() == a] for a, c in baddr.items() if c > 1}
gsfx = []
for m in linked:
    g, bg = num(m["TOTAL_GSF"]), num(m["BERDO_GROSS_FLOOR_AREA_SF_2023"])
    if g and bg and not (0.8 <= bg / g <= 1.25):
        gsfx.append((abs(math.log(bg / g)), f"{m['BUILDING_ID']} {m['SCHOOL_NAME_BUILDBPS']}: BuildBPS {g:,} sf vs BERDO {bg:,.0f} sf (x{bg / g:.2f}), link: {m['BERDO_LINK_METHOD']}"))
gsfx.sort(reverse=True)
check("C6", "BERDO link quality (one energy record per building?)", "WARN" if bshare or gsfx else "PASS",
      f"{len(bshare)} BERDO addresses are attached to more than one building (same energy numbers repeated); "
      f"{len(gsfx)} linked buildings have a BERDO floor area more than 25% off the BuildBPS floor area, a sign the energy record "
      f"covers a different or larger property. {N - len(linked)} buildings have no energy record at all.",
      [f"{a}: {v}" for a, v in sorted(bshare.items())][:2] + [g[1] for g in gsfx[:3]])

ratios = []
for m in linked:
    gas, el, ghg = num(m["GAS_KBTU_2023"]) or 0, num(m["ELECTRICITY_KBTU_2023"]) or 0, num(m["GHG_MTCO2E_2023"])
    oil, st = num(m["FUEL_OIL_2_KBTU_2023"]) or 0, num(m["STEAM_KBTU_2023"]) or 0
    est_t = (gas * 0.05311 + oil * 0.07421 + st * 0.06640 + el / 3.412 * 0.30) / 1000  # metric tons CO2e, rough
    if ghg and est_t > 1:
        ratios.append(ghg / est_t)
med = statistics.median(ratios) if ratios else None
check("C7", "GHG_MTCO2E_2023 units", "FAIL" if med and med > 100 else "PASS",
      (f"Column name says metric tons, but values are about {med:,.0f}x what the building's own gas and electricity imply in "
       f"metric tons (median over {len(ratios)} buildings), i.e. the numbers are kilograms. Read as tons, one elementary school "
       f"would emit more than a small city. Divide by 1,000.") if med else "no data",
      [f"{m['BUILDING_ID']} {m['SCHOOL_NAME_BUILDBPS']}: GHG_MTCO2E_2023={num(m['GHG_MTCO2E_2023']):,.0f} for {num(m['TOTAL_GSF']):,} sf"
       for m in linked[:3] if num(m["GHG_MTCO2E_2023"])])

ctx = json.loads((DATA / "SIMULATED_district_context.json").read_text())
anc = ctx["real_anchor"]
fy27 = cap_bps["FY27"]
tb = sum(num(r["total_budget"]) or 0 for r in fy27)
okc = len(fy27) == anc["bps_projects_in_fy27_31_plan"] and abs(tb - anc["bps_total_budget_usd"]) < 1
pn27 = Counter(r["project_number"] for r in fy27)
by27 = defaultdict(list)
for r in fy27:
    by27[r["project_number"]].append(num(r["total_budget"]) or 0)
dedup27 = sum(max(v) for v in by27.values())
same_budget = all(len(set(v)) == 1 for v in by27.values())
check("C8", "District context 'real anchor' vs the FY27 capital plan", "FAIL" if (not okc or dedup27 != tb) else "PASS",
      f"context says {anc['bps_projects_in_fy27_31_plan']} projects / {money(anc['bps_total_budget_usd'])}. The file has {len(fy27)} BPS rows "
      f"summing to {money(tb)}, so the anchor reproduces, but those rows are only {len(pn27)} distinct projects: multi-school projects "
      f"repeat on one row per school, each row carrying the whole project budget (identical within every project: {same_budget}). "
      f"Counting each project once gives {money(dedup27)}. The anchor overstates the BPS plan by {money(tb - dedup27)} ({pct(tb - dedup27, dedup27)}).",
      [f"{k} x{len(v)} rows, each {money(v[0])}" for k, v in sorted(by27.items(), key=lambda x: -(len(x[1]) - 1) * x[1][0]) if len(v) > 1][:4])
cap5 = ctx["total_new_capacity_5yr_usd_sim"]
check("C9", "Context arithmetic", "PASS" if cap5 == 5 * ctx["new_capital_capacity_usd_per_year_sim"] else "FAIL",
      f"5 x {money(ctx['new_capital_capacity_usd_per_year_sim'])} = {money(cap5)} stated")

G = ["pk_cnt", "k_cnt"] + [f"g{i}_cnt" for i in range(1, 13)] + ["sp_cnt"]
gs = []
for r in rows("select * from public_enrollment_history"):
    t = num(r["total_cnt"])
    s = sum(num(r[g]) or 0 for g in G)
    if t is not None and s != t:
        gs.append(f"{r['sy']} {r['org_code']} {r['org_name']}: grades sum {s} vs total {t}")
graded("C10", "Enrollment history: grade counts add up to the total", len(gs), f"{len(gs)} of 4,363 rows where pk+k+g1..g12+sp differs from total_cnt", gs, level="WARN")
dist = {num(r["sy"]): num(r["total_cnt"]) for r in rows("select sy,total_cnt from public_enrollment_history where org_type='District'")}
sch = defaultdict(int)
for r in rows("select sy,total_cnt from public_enrollment_history where org_type='School'"):
    sch[num(r["sy"])] += num(r["total_cnt"]) or 0
dist_blank = sorted(y for y, v in dist.items() if v is None)
dd_ = [(y, dist[y], sch[y]) for y in sorted(dist) if dist[y] is not None and dist[y] != sch[y]]
check("C11", "District row vs sum of schools", "INFO" if dd_ else "PASS",
      f"{len(dd_)} of {len(dist)} years where the District row differs from the sum of School rows. "
      f"Summing the whole file double-counts: filter org_type."
      + (f" District total is blank for {dist_blank}." if dist_blank else ""), [f"{y}: district {d:,} vs schools {s:,}" for y, d, s in dd_[-3:]])

# =====================================================================================
# D. Simulated data: internal consistency
# =====================================================================================
systems = rows("select * from simulated_building_systems")
LABEL = {1: "Excellent", 2: "Good", 3: "Fair", 4: "Poor", 5: "Critical"}
URG = {1: "", 2: "", 3: "Within 5 years", 4: "Within 2 years", 5: "Immediate"}
s_bad = defaultdict(list)
for s in systems:
    b = s["BUILDING_ID"]
    tag = f"{b} {s['SYSTEM']}"
    c, rep, rpl = num(s["CONDITION_1_TO_5"]), num(s["REPAIR_COST_USD"]), num(s["REPLACEMENT_COST_USD"])
    inst, life = num(s["INSTALL_OR_LAST_REPLACED"]), num(s["EXPECTED_LIFE_YRS"])
    yb = num(B.get(b, {}).get("YEAR_BUILT"))
    ay = int(re.search(r"\((\d{4})\)", s["ASSESSED_BY"] or "(0000)").group(1))
    if c not in LABEL or s["CONDITION_LABEL"] != LABEL.get(c) or (s["URGENCY"] or "") != URG.get(c):
        s_bad["condition/label/urgency disagree"].append(f"{tag}: {c} {s['CONDITION_LABEL']!r} {s['URGENCY']!r}")
    if rep is None or rpl is None or rep < 0 or rpl <= 0:
        s_bad["missing or non-positive cost"].append(f"{tag}: repair {s['REPAIR_COST_USD']!r} replace {s['REPLACEMENT_COST_USD']!r}")
    elif rep > rpl:
        s_bad["repair cost exceeds replacement cost"].append(f"{tag}: repair {money(rep)} > replace {money(rpl)}")
    if c and c >= 4 and not rep:
        s_bad["Poor/Critical with zero repair cost"].append(tag)
    if c and c >= 3 and blank(s["DEFICIENCY"]):
        s_bad["Fair or worse with no deficiency text"].append(tag)
    if inst is None:
        s_bad["no install year"].append(f"{tag} (basis: {s['CONDITION_BASIS']})")
    else:
        if inst > 2026:
            s_bad["install year in the future"].append(f"{tag}: {inst}")
        if inst > ay:
            s_bad["installed after the assessment that rated it"].append(f"{tag}: installed {inst}, {s['ASSESSED_BY']}")
        if yb and inst < yb:
            s_bad["installed before the building was built"].append(f"{tag}: installed {inst}, built {yb}")
        if "replaced since 2016" in (s["CONDITION_BASIS"] or "") and inst < 2016:
            s_bad["basis says replaced since 2016 but install year is earlier"].append(f"{tag}: {inst}")
        if life and c:
            if 2026 - inst <= 3 and c >= 4:
                s_bad["3 years old or newer but Poor/Critical"].append(f"{tag}: installed {inst}, condition {c}")
            if 2026 - inst > 2 * life and c <= 2:
                s_bad["more than twice its expected life but Good/Excellent"].append(f"{tag}: installed {inst}, life {life}, condition {c}")
    if "not present" in (s["CONDITION_BASIS"] or "") and (rep or 0) > 0 and c and c <= 2:
        pass
HARD = {"condition/label/urgency disagree", "missing or non-positive cost", "repair cost exceeds replacement cost",
        "install year in the future", "installed before the building was built"}
for k in ["condition/label/urgency disagree", "missing or non-positive cost", "repair cost exceeds replacement cost",
          "Poor/Critical with zero repair cost", "Fair or worse with no deficiency text", "no install year",
          "install year in the future", "installed after the assessment that rated it",
          "installed before the building was built", "basis says replaced since 2016 but install year is earlier",
          "3 years old or newer but Poor/Critical", "more than twice its expected life but Good/Excellent"]:
    pass
hard = sum(len(v) for k, v in s_bad.items() if k in HARD)
soft = {k: len(v) for k, v in s_bad.items() if k not in HARD}
graded("D1", "Building systems: hard rules", hard,
       f"{len(systems)} system rows: condition 1-5 matches label and urgency; costs present; repair <= replacement; "
       f"install year not in the future and not before the building", [f"{k}: {len(v)}, e.g. {v[:2]}" for k, v in s_bad.items() if k in HARD])
check("D2", "Building systems: plausibility", "WARN" if soft else "PASS",
      f"soft rule hits out of {len(systems)} rows: {soft}", [f"{k}: {v[:2]}" for k, v in s_bad.items() if k not in HARD])

np_ = [s for s in systems if "not present" in (s["CONDITION_BASIS"] or "")]
np_cost = sum(num(s["REPAIR_COST_USD"]) or 0 for s in np_)
np_cond = Counter(num(s["CONDITION_1_TO_5"]) for s in np_)
tot_backlog = sum(num(s["REPAIR_COST_USD"]) or 0 for s in systems)
check("D3", "Systems BuildBPS recorded as 'not present'", "WARN" if np_ else "PASS",
      f"{len(np_)} rows have basis 'BuildBPS 2015: not present' yet carry a condition {dict(sorted(np_cond.items()))} and "
      f"{money(np_cost)} of repair cost ({pct(np_cost, tot_backlog)} of the {money(tot_backlog)} backlog). "
      f"Check what a rating on an absent system means before ranking on it.",
      [f"{s['BUILDING_ID']} {s['SYSTEM']}: condition {s['CONDITION_1_TO_5']}, repair {money(num(s['REPAIR_COST_USD']) or 0)}, deficiency {s['DEFICIENCY']!r}" for s in np_[:4]])

psf = defaultdict(list)
for s in systems:
    g, rpl = num(B[s["BUILDING_ID"]]["TOTAL_GSF"]) if s["BUILDING_ID"] in B else None, num(s["REPLACEMENT_COST_USD"])
    if g and rpl:
        psf[s["SYSTEM"]].append((rpl / g, s["BUILDING_ID"]))
spread = []
for k, v in psf.items():
    xs = sorted(x for x, _ in v)
    lo, mid, hi = xs[0], statistics.median(xs), xs[-1]
    if hi / lo > 3:
        spread.append(f"{k}: ${lo:.1f} to ${hi:.1f}/sf (median ${mid:.1f})")
nogsf = [b for b, m in B.items() if not num(m["TOTAL_GSF"])]
check("D4", "Replacement cost per square foot is consistent within each system", "INFO" if spread or nogsf else "PASS",
      f"{len(psf) - len(spread)} of {len(psf)} systems have replacement $/sf within a 3x band across buildings; "
      f"{len(nogsf)} buildings have no TOTAL_GSF to scale by {nogsf[:5]}", spread)

bl = defaultdict(lambda: [0, 0, 0])
for s in systems:
    x = bl[s["BUILDING_ID"]]
    x[0] += num(s["REPAIR_COST_USD"]) or 0
    x[1] += num(s["REPLACEMENT_COST_USD"]) or 0
    if (num(s["CONDITION_1_TO_5"]) or 0) >= 4:
        x[2] += num(s["REPAIR_COST_USD"]) or 0
opts = defaultdict(dict)
for r in rows("select * from simulated_cost_options"):
    opts[r["BUILDING_ID"]][r["OPTION"]] = r
REPL = "Replace (new building)"
REPAIR = "Repair: Poor/Critical systems only"
fits = {}
for name, den in (("sum of system replacement costs", lambda b: bl[b][1]),
                  ("Replace-option low cost", lambda b: num(opts[b][REPL]["COST_LOW_USD"]) if REPL in opts[b] else None),
                  ("Replace-option high cost", lambda b: num(opts[b][REPL]["COST_HIGH_USD"]) if REPL in opts[b] else None),
                  ("Replace-option midpoint", lambda b: (num(opts[b][REPL]["COST_LOW_USD"]) + num(opts[b][REPL]["COST_HIGH_USD"])) / 2 if REPL in opts[b] else None)):
    errs = [abs(bl[b][0] / den(b) - num(attrs[b]["FCI_SIM"])) for b in bids if b in attrs and den(b) and num(attrs[b]["FCI_SIM"]) is not None]
    fits[name] = (max(errs), statistics.median(errs)) if errs else (9, 9)
best = min(fits, key=lambda k: fits[k][0])
fci_ok = fits[best][0] <= 0.0015
fci_ex = []
for b in sorted(bids, key=lambda b: -abs(bl[b][0] / bl[b][1] - (num(attrs[b]["FCI_SIM"]) or 0)) if bl[b][1] and b in attrs else 0)[:4]:
    if bl[b][1] and b in attrs:
        fci_ex.append(f"{b}: FCI_SIM {attrs[b]['FCI_SIM']} vs systems repair/replacement {bl[b][0] / bl[b][1]:.3f}")
check("D5", "FCI_SIM reproduces from the systems table", "PASS" if fci_ok else "WARN",
      f"best formula: total repair / {best}, max abs error {fits[best][0]:.4f}, median {fits[best][1]:.4f}. "
      + ("FCI and the systems table tell the same story." if fci_ok else
         "No simple formula reproduces FCI_SIM, so FCI and system-level backlog can rank buildings differently. Others tried: "
         + "; ".join(f"{k} max err {v[0]:.3f}" for k, v in fits.items() if k != best)), () if fci_ok else fci_ex)
if not fci_ok:
    xs = [bl[b][0] / bl[b][1] for b in sorted(bids) if bl[b][1] and b in attrs]
    ys = [num(attrs[b]["FCI_SIM"]) for b in sorted(bids) if bl[b][1] and b in attrs]
    RESULTS[-1]["detail"] += f". Rank correlation between FCI_SIM and systems repair/replacement: {spearman(xs, ys):.2f}."

ORDER_OPT = [REPAIR, "Renovate in place", "Addition / renovation", REPL]
o_bad = defaultdict(list)
rr = []
for b in sorted(bids):
    o = opts.get(b, {})
    seq = [o.get(k) for k in ORDER_OPT]
    if any(x is None for x in seq):
        o_bad["missing one of the four options"].append(b)
        continue
    for k, x in zip(ORDER_OPT, seq):
        lo, hi = num(x["COST_LOW_USD"]), num(x["COST_HIGH_USD"])
        yl, yh = num(x["DURATION_YEARS_LOW"]), num(x["DURATION_YEARS_HIGH"])
        if lo is None or hi is None or lo <= 0:
            o_bad["missing or non-positive cost"].append(f"{b} {k}")
        elif lo > hi:
            o_bad["low cost above high cost"].append(f"{b} {k}: {money(lo)} > {money(hi)}")
        if yl is None or yh is None or yl > yh:
            o_bad["duration low above high"].append(f"{b} {k}: {yl}-{yh}")
    lows = [num(x["COST_LOW_USD"]) or 0 for x in seq]
    highs = [num(x["COST_HIGH_USD"]) or 0 for x in seq]
    if lows != sorted(lows) or highs != sorted(highs):
        o_bad["options not in ascending cost order (repair < renovate < add/reno < replace)"].append(f"{b}: lows {lows}")
    if bl[b][2]:
        rr.append(((lows[0] + highs[0]) / 2 / bl[b][2], b, lows[0], highs[0], bl[b][2]))
    elif lows[0] > 0:
        o_bad["repair option priced but no Poor/Critical systems"].append(f"{b}: {money(lows[0])}-{money(highs[0])}")
HARD_O = {"missing one of the four options", "missing or non-positive cost", "low cost above high cost", "duration low above high"}
graded("D6", "Cost options: hard rules", sum(len(v) for k, v in o_bad.items() if k in HARD_O),
       "4 options per building, low <= high (compared as numbers), durations ordered",
       [f"{k}: {len(v)}, e.g. {v[:3]}" for k, v in o_bad.items() if k in HARD_O])
soft_o = {k: v for k, v in o_bad.items() if k not in HARD_O}
graded("D7", "Cost options: ordering", sum(len(v) for v in soft_o.values()),
       "repair < renovate < addition/renovation < replace for every building", [f"{k}: {len(v)}, e.g. {v[:3]}" for k, v in soft_o.items()], level="WARN")
rr.sort()
outside = [x for x in rr if not (x[2] <= x[4] <= x[3])]
rmed = statistics.median(x[0] for x in rr) if rr else None
check("D8", "Repair option vs the systems table's Poor/Critical backlog", "WARN" if rr and len(outside) > 0.1 * len(rr) else "PASS",
      f"The option is labelled 'Repair: Poor/Critical systems only'. For {len(outside)} of {len(rr)} buildings the summed repair cost of "
      f"condition 4-5 systems falls outside the option's low-high range; option midpoint / systems backlog has median "
      f"{rmed:.2f}, range {rr[0][0]:.2f} to {rr[-1][0]:.2f}; against the building's whole backlog (all 18 systems) the median is "
      f"{statistics.median((x[2] + x[3]) / 2 / bl[x[1]][0] for x in rr):.2f}. Two different 'cost to repair' numbers exist per building.",
      [f"{x[1]}: option {money(x[2])}-{money(x[3])} vs systems {money(x[4])}" for x in (rr[:2] + rr[-2:])])

cap_by_code = defaultdict(int)
for m in master:
    if not blank(m["DESE_SCHOOL_CODE"]):
        cap_by_code[m["DESE_SCHOOL_CODE"]] += num(attrs[m["BUILDING_ID"]]["DESIGN_CAPACITY_SIM"]) or 0
st_bad, util_x = [], []
seen = set()
for m in master:
    a = attrs[m["BUILDING_ID"]]
    e, st = num(m["ENROLLMENT_SY2026"]), a["BUILDING_STATUS_SIM"]
    if st == "Occupied - school" and not e:
        st_bad.append(f"{m['BUILDING_ID']} {m['SCHOOL_NAME_BUILDBPS']}: 'Occupied - school' but no SY2026 enrollment")
    if st != "Occupied - school" and e:
        st_bad.append(f"{m['BUILDING_ID']} {m['SCHOOL_NAME_BUILDBPS']}: '{st}' but SY2026 enrollment {e} ({m['DESE_SCHOOL_NAME_SY2026']})")
    c = m["DESE_SCHOOL_CODE"]
    if e and c and c not in seen and cap_by_code[c]:
        seen.add(c)
        u = e / cap_by_code[c]
        if u > 1.3 or u < 0.4:
            util_x.append((u, f"{c} {m['DESE_SCHOOL_NAME_SY2026']}: {e} students / {cap_by_code[c]} seats = {u:.0%}"))
    if num(a["DESIGN_CAPACITY_SIM"]) in (None, 0):
        st_bad.append(f"{m['BUILDING_ID']}: no design capacity")
graded("D9", "Building status agrees with enrollment", len(st_bad),
       f"{len(st_bad)} buildings where BUILDING_STATUS_SIM contradicts the real SY2026 enrollment in the master table", st_bad)
util_x.sort()
check("D10", "Utilisation extremes (enrollment / simulated capacity, per school)", "INFO",
      f"{sum(1 for u, _ in util_x if u > 1.3)} schools above 130%, {sum(1 for u, _ in util_x if u < 0.4)} below 40%, of {len(seen)} schools",
      [x[1] for x in util_x[:2] + util_x[-3:]])
fr = [num(a["FCI_SIM"]) for a in attrs.values()]
graded("D11", "FCI_SIM in range", sum(1 for f in fr if f is None or not (0 <= f <= 1)), f"range {min(fr)} to {max(fr)}, median {statistics.median(fr)}")

# ---- work orders
wos = rows("select * from simulated_work_orders")
w_bad = defaultdict(list)
ids = Counter(w["WORK_ORDER_ID"] for w in wos)
for w in wos:
    o, c = iso(w["DATE_OPENED"]), iso(w["DATE_CLOSED"])
    tag = w["WORK_ORDER_ID"]
    if ids[tag] > 1:
        w_bad["duplicate WORK_ORDER_ID"].append(tag)
    if not o:
        w_bad["unparseable DATE_OPENED"].append(f"{tag}: {w['DATE_OPENED']!r}")
    elif not (date(2021, 12, 1) <= o <= date(2026, 11, 30)):
        w_bad["DATE_OPENED outside Dec 2021-Nov 2026"].append(f"{tag}: {o}")
    if w["STATUS"] == "Closed":
        if not c:
            w_bad["Closed with no DATE_CLOSED"].append(tag)
        elif o and c < o:
            w_bad["closed before opened"].append(f"{tag}: {o} -> {c}")
        elif c > date(2026, 12, 5):
            w_bad["closed in the future"].append(f"{tag}: {c}")
        if num(w["LABOR_HOURS"]) is None:
            w_bad["Closed with no labor hours"].append(tag)
    else:
        if not blank(w["DATE_CLOSED"]):
            w_bad["not Closed but has DATE_CLOSED"].append(f"{tag}: {w['STATUS']} {w['DATE_CLOSED']}")
        elif c and o and c < o:
            w_bad["closed before opened"].append(tag)
    if c and o and c < o and w["STATUS"] != "Closed":
        w_bad["closed before opened"].append(f"{tag}: {o} -> {c}")
    for k in ("LABOR_HOURS", "MATERIAL_COST_USD"):
        if (num(w[k]) or 0) < 0:
            w_bad[f"negative {k}"].append(f"{tag}: {w[k]}")
graded("D12", "Work orders: hard rules", sum(len(v) for v in w_bad.values()),
       f"{len(wos):,} tickets: unique IDs, valid dates inside the stated window, closed on or after opened, "
       f"status consistent with DATE_CLOSED, non-negative hours and cost", [f"{k}: {len(v)}, e.g. {v[:3]}" for k, v in w_bad.items()])

stale = [w for w in wos if w["STATUS"] != "Closed" and iso(w["DATE_OPENED"]) and iso(w["DATE_OPENED"]) < date(2025, 11, 30)]
openc = Counter(w["STATUS"] for w in wos)
old_em = [w for w in stale if w["PRIORITY"] == "Emergency"]
check("D13", "Open tickets that are years old", "INFO" if stale else "PASS",
      f"{len(wos) - openc['Closed']} tickets are not Closed; {len(stale)} of them were opened more than a year before the data ends, "
      f"including {len(old_em)} Emergency tickets. Open tickets are spread across the whole five years rather than bunched at the "
      f"end, so 'open ticket count' is not a measure of current workload.",
      [f"{w['WORK_ORDER_ID']} {w['BUILDING_ID']} opened {w['DATE_OPENED']} {w['PRIORITY']} {w['STATUS']}: {w['DESCRIPTION']}" for w in sorted(old_em, key=lambda w: w["DATE_OPENED"])[:3]])

wo_b = defaultdict(Counter)
for w in wos:
    wo_b[w["BUILDING_ID"]][w["TRADE"]] += 1
sys_cond = defaultdict(lambda: defaultdict(list))
for s in systems:
    sys_cond[s["BUILDING_ID"]][s["SYSTEM_GROUP"]].append(num(s["CONDITION_1_TO_5"]) or 0)
    sys_cond[s["BUILDING_ID"]]["sys:" + s["SYSTEM"]].append(num(s["CONDITION_1_TO_5"]) or 0)
PAIRS = [("HVAC", "HVAC"), ("Roofing", "sys:Roof"), ("Plumbing", "Plumbing"), ("Electrical", "Electrical"),
         ("Elevator", "Conveying"), ("Life safety", "Life safety"), ("Carpentry", "Envelope"), ("Grounds", "Site")]
order = sorted(bids)
sig = []
rhos = []
for trade, grp in PAIRS:
    xs = [statistics.mean(sys_cond[b][grp]) for b in order]
    raw_ = [wo_b[b][trade] for b in order]
    per = [wo_b[b][trade] / (num(B[b]["TOTAL_GSF"]) or 1) for b in order if num(B[b]["TOTAL_GSF"])]
    xs2 = [statistics.mean(sys_cond[b][grp]) for b in order if num(B[b]["TOTAL_GSF"])]
    r1, r2 = spearman(xs, raw_), spearman(xs2, per)
    rhos.append(r2 or 0)
    sig.append(f"{trade} tickets vs {grp.replace('sys:', '')} condition: rho {r1:+.2f} raw, {r2:+.2f} per sq ft")
tot_t = [sum(wo_b[b].values()) for b in order]
r_gsf = spearman([num(B[b]["TOTAL_GSF"]) or 0 for b in order], tot_t)
r_fci = spearman([num(attrs[b]["FCI_SIM"]) or 0 for b in order], tot_t)
strong = sum(1 for r in rhos if r >= 0.3)
check("D14", "Do work orders carry signal about building condition?", "WARN",
      f"Raw ticket counts mostly measure building size: total tickets vs floor area rho {r_gsf:+.2f}, vs FCI_SIM rho {r_fci:+.2f}, "
      f"and per building they range {min(tot_t)} to {max(tot_t)} (median {statistics.median(tot_t):.0f}). Divided by floor area, a real "
      f"signal appears: {strong} of {len(PAIRS)} trades correlate at +0.3 or better with the condition of the matching systems "
      f"(positive = worse systems, more tickets). Use tickets per square foot, never raw counts.", sig, cap=8)

mon = defaultdict(Counter)
heat = Counter()
for w in wos:
    o = iso(w["DATE_OPENED"])
    if o:
        mon[w["TRADE"]][o.month] += 1
        if re.search(r"no heat|radiator|boiler|cold", w["DESCRIPTION"] or "", re.I):
            heat[o.month] += 1
hv = mon["HVAC"]
winter, summer = sum(hv[m] for m in (12, 1, 2)), sum(hv[m] for m in (6, 7, 8))
hw, hs = sum(heat[m] for m in (12, 1, 2)), sum(heat[m] for m in (6, 7, 8))
check("D15", "Work-order seasonality", "INFO",
      f"HVAC tickets: {winter} in Dec-Feb vs {summer} in Jun-Aug; heating-worded tickets (no heat/radiator/boiler/cold): {hw} winter vs {hs} summer. "
      + ("Seasonal pattern present." if hw > 1.5 * max(hs, 1) else "No seasonal pattern: heating complaints arrive evenly year-round."),
      [f"HVAC by month Jan..Dec: {[hv[m] for m in range(1, 13)]}", f"heating-worded by month: {[heat[m] for m in range(1, 13)]}"])
desc = Counter(re.sub(r"\d+", "#", w["DESCRIPTION"] or "") for w in wos)
check("D16", "Work-order descriptions are templated", "INFO",
      f"{len(desc)} distinct description templates across {len(wos):,} tickets once room numbers are masked; "
      f"free-text mining will find these {len(desc)} phrases and nothing else.", [f"{k!r} x{v}" for k, v in desc.most_common(4)])
nonschool = [b for b in order if attrs[b]["BUILDING_STATUS_SIM"] == "Vacant"]
vt = [sum(wo_b[b].values()) for b in nonschool]
ot = [sum(wo_b[b].values()) for b in order if attrs[b]["BUILDING_STATUS_SIM"] == "Occupied - school"]
check("D17", "Vacant buildings still generate tickets", "INFO",
      f"{len(nonschool)} Vacant buildings average {statistics.mean(vt):.0f} tickets each vs {statistics.mean(ot):.0f} for occupied schools")

# ---- projections
BANDS = {"PK_5": ["pk_cnt", "k_cnt", "g1_cnt", "g2_cnt", "g3_cnt", "g4_cnt", "g5_cnt"], "G6_8": ["g6_cnt", "g7_cnt", "g8_cnt"],
         "G9_12": ["g9_cnt", "g10_cnt", "g11_cnt", "g12_cnt"]}
h26 = {r["org_code"]: r for r in rows("select * from public_enrollment_history where sy='2026' and org_type='School'")}
pb = defaultdict(dict)
for r in proj_rows:
    pb[(r["DESE_SCHOOL_CODE"], r["GRADE_BAND"])][num(r["SCHOOL_YEAR"])] = (num(r["PROJECTED_ENROLLMENT"]), num(r["ACTUAL_SY2026"]))
p_bad = defaultdict(list)
sp_lost = 0
for (c, band), ys in pb.items():
    if sorted(ys) != list(range(2027, 2037)):
        p_bad["not exactly SY2027-SY2036"].append(f"{c} {band}: {sorted(ys)}")
    act = {a for _, a in ys.values()}
    a = next(iter(act))
    if len(act) > 1:
        p_bad["ACTUAL_SY2026 changes between rows"].append(f"{c} {band}")
    h = h26.get(c)
    if h:
        hb = sum(num(h[g]) or 0 for g in BANDS[band])
        if hb != a:
            p_bad["ACTUAL_SY2026 differs from DESE grade-band total"].append(f"{c} {band}: file {a} vs DESE {hb}")
    seq = [a] + [ys[y][0] for y in sorted(ys)]
    if any(v is None or v < 0 for v in seq):
        p_bad["negative or missing projection"].append(f"{c} {band}")
        continue
    for i in range(1, len(seq)):
        if seq[i - 1] >= 30 and abs(seq[i] - seq[i - 1]) / seq[i - 1] > 0.15:
            p_bad["year-on-year change above 15%"].append(f"{c} {band} SY{2026 + i}: {seq[i - 1]} -> {seq[i]}")
            break
for c in proj_codes:
    h = h26.get(c)
    if h:
        have = {b for (cc, b) in pb if cc == c}
        for band, gcols in BANDS.items():
            hb = sum(num(h[g]) or 0 for g in gcols)
            if hb > 0 and band not in have:
                p_bad["grade band has students in SY2026 but no projection"].append(f"{c} {h['org_name']} {band}: {hb} students")
        sp_lost += num(h["sp_cnt"]) or 0
graded("D18", "Enrollment projections: structure and continuity", sum(len(v) for v in p_bad.values()),
       f"{len(pb)} school-band series, 10 years each, starting from the real SY2026 figure",
       [f"{k}: {len(v)}, e.g. {v[:3]}" for k, v in p_bad.items()], level="WARN")
tot26 = sum(hist26.get(c) or 0 for c in proj_codes)
p27 = sum(ys[2027][0] or 0 for ys in pb.values() if 2027 in ys)
p36 = sum(ys[2036][0] or 0 for ys in pb.values() if 2036 in ys)
check("D19", "Projection totals vs district", "INFO",
      f"Projected schools held {tot26:,} students in SY2026 (district row: {dist.get(2026):,}). Projection sums to {p27:,} in SY2027 and "
      f"{p36:,} in SY2036 ({pct(p36 - tot26, tot26)} change). The 'SP' (special, ungraded) count of {sp_lost} students is in no grade band, "
      f"so band sums sit below school totals by that amount.")

# =====================================================================================
# E. Public-data traps (catalogue only)
# =====================================================================================
e_bad = Counter()
e_ex = defaultdict(list)
inv = Counter()
yrs = Counter()
neg_total = 0.0
n_e = 0
for r in con.execute("select * from public_energy_monthly_bps"):
    n_e += 1
    inv[r["InvoiceID"]] += 1
    d, f, t = iso(r["InvoiceDate"]), iso(r["FromDate"]), iso(r["ToDate"])
    tc, dc, sc = num(r["TotalCost"]), num(r["DeliveryCost"]), num(r["SupplyCost"])
    for k, v in (("InvoiceDate", d), ("FromDate", f), ("ToDate", t)):
        if v is None:
            e_bad[f"{k} missing or unparseable"] += 1
        elif not (2010 <= v.year <= 2026):
            e_bad[f"{k} outside 2010-2026"] += 1
            if len(e_ex[f"{k} outside 2010-2026"]) < 3:
                e_ex[f"{k} outside 2010-2026"].append(f"InvoiceID {r['InvoiceID']}: {k}={r[k]}")
    if d:
        yrs[d.year] += 1
    if f and t:
        if t < f:
            e_bad["ToDate before FromDate"] += 1
        upd = num(r["UsagePeriodDays"])
        if upd is not None and abs((t - f).days - upd) > 1:
            e_bad["UsagePeriodDays disagrees with From/To by more than a day"] += 1
        if (t - f).days > 100:
            e_bad["billing period longer than 100 days"] += 1
    if tc is not None and tc < 0:
        e_bad["negative TotalCost (credits/reversals)"] += 1
        neg_total += tc
    if tc is not None and dc is not None and sc is not None and abs(dc + sc - tc) > 0.02:
        e_bad["DeliveryCost + SupplyCost != TotalCost"] += 1
    if blank(r["UomName"]):
        e_bad["no unit of measure"] += 1
    if (num(r["TotalConsumption"]) or 0) < 0:
        e_bad["negative consumption"] += 1
    if blank(r["StreetAddress"]):
        e_bad["no street address"] += 1
dupi = sum(c for c in inv.values() if c > 1)
if dupi:
    e_bad["rows sharing an InvoiceID"] = dupi
check("E1", "Utility invoices: row-level traps", "WARN",
      f"{n_e:,} invoices. " + "; ".join(f"{k}: {v:,}" for k, v in sorted(e_bad.items(), key=lambda x: -x[1]))
      + f". Negative invoices total {money(neg_total)}.", [x for v in e_ex.values() for x in v])
dupe = rows("""select substr(InvoiceDate,1,4) y, sum(c-1) n, sum((c-1)*tc) cost from
    (select InvoiceDate, AccountNumber, EnergyTypeName, FromDate, ToDate, cast(TotalCost as real) tc, TotalConsumption, count(*) c
     from public_energy_monthly_bps group by 1,2,3,4,5,6,7 having c>1) group by 1 order by 1""")
dn, dc_ = sum(r["n"] for r in dupe), sum(r["cost"] or 0 for r in dupe)
check("E9", "Utility invoices: likely duplicates", "WARN" if dn else "PASS",
      f"{dn:,} invoices repeat another invoice exactly (same account, fuel, invoice date, period, cost and consumption) under a different "
      f"InvoiceID, worth {money(dc_)} ({pct(dc_, tot_cost)} of all billed dollars) and concentrated in 2019-2025. InvoiceID is unique, so "
      f"de-duplicating on it does nothing. Likely double-loaded; not proven.",
      [f"{r['y']}: {r['n']} extra rows, {money(r['cost'] or 0)}" for r in dupe if (r["cost"] or 0) > 400000], cap=8)
acct = {int(r[0]): r[1] for r in con.execute("select substr(InvoiceDate,1,4), count(distinct AccountNumber) from public_energy_monthly_bps group by 1") if r[0] and r[0].isdigit() and 2010 <= int(r[0]) <= 2026}
thin = {y: c for y, c in sorted(yrs.items()) if 2010 <= y <= 2026}
medy = statistics.median(thin.values())
part = {y: c for y, c in thin.items() if c < 0.7 * medy}
check("E2", "Utility invoices: partial years", "WARN" if part else "PASS",
      f"invoices per year: {thin}. Years well below the median ({medy:.0f}) are partial: {part}; 2026 stops in November. "
      f"Distinct account numbers per year: {acct}: the count roughly doubles in 2019 and 2021-2024, when a second, hyphenated "
      f"account-number format appears, so per-account trends break there.")
units = defaultdict(Counter)
for r in con.execute("select EnergyTypeName, UomName, count(*) from public_energy_monthly_bps group by 1,2"):
    units[r[0]][r[1] or "(blank)"] = r[2]
mixed = {k: dict(v) for k, v in units.items() if len(v) > 1}
check("E3", "Utility invoices: mixed units within a fuel", "WARN" if mixed else "PASS",
      f"{len(mixed)} fuel types are billed in more than one unit; summing TotalConsumption without converting is wrong", [f"{k}: {v}" for k, v in mixed.items()])

pos = [f"{b}: LON={m['LON']}" for b, m in B.items() if (num(m["LON"]) or 0) > 0]
oob = [f"{b}: {m['LAT']},{m['LON']}" for b, m in B.items() if not (42.22 <= (num(m["LAT"]) or 0) <= 42.40 and 70.98 <= abs(num(m["LON"]) or 0) <= 71.20)]
check("E4", "Master coordinates", "WARN" if pos or oob else "PASS",
      f"{len(pos)} buildings have a positive longitude (plots in Kyrgyzstan unless the sign is flipped); {len(oob)} fall outside a Boston bounding box even after flipping", pos + oob)
cdup = []
for fy, (t, dep, pn, loc, title, bud, lat, lon) in CAP.items():
    rs = cap_bps[fy]
    by = defaultdict(list)
    for r in rs:
        by[r[pn]].append(num(r[bud]) or 0)
    naive_sum = sum(sum(v) for v in by.values())
    dedup = sum(max(v) for v in by.values())
    multi = {k: v for k, v in by.items() if len(v) > 1}
    cdup.append((naive_sum - dedup, f"{fy}: {len(rs)} BPS rows, {len(by)} project numbers, {len(multi)} repeated; "
                 f"sum of rows {money(naive_sum)} vs one-per-project {money(dedup)} (over-count {money(naive_sum - dedup)})"))
check("E6", "Capital plans: a project can appear on several rows", "WARN" if any(c[0] > 0 for c in cdup) else "PASS",
      "Rows are map features, one per location; where a project number repeats, each row carries the full project budget", [c[1] for c in cdup])
titles = defaultdict(dict)
for fy, (t, dep, pn, loc, title, bud, lat, lon) in CAP.items():
    for r in cap_bps[fy]:
        titles[r[pn]][fy] = (r[title] or "").strip()
retitled = {k: v for k, v in titles.items() if len({re.sub(r"\W+", "", x.lower()) for x in v.values()}) > 1}
once = sum(1 for v in titles.values() if len(v) == 1)
check("E7", "Capital plans: project numbers across FY24-FY27", "INFO",
      f"{len(titles)} BPS project numbers overall; {once} appear in only one year; {len(retitled)} keep their number but change title. "
      f"Tracking 'slipped or dropped' by number works, but check retitled ones by hand.", [f"{k}: {v}" for k, v in list(retitled.items())[:3]])

BERDO = {2017: ("Address", "Gross_Sq_Ft", "Site_EUI", "EnergyStar_Score", "GHG_Emissions"),
         2018: ("FIRST_Addr", "FIRST_Gros", "FIRST_Site", "FIRST_Ener", "FIRST_GHG_"),
         2019: ("Address", "Gross_Sq_Ft", "Site_EUI", "EnergyStar_Score", "GHG_Emissions"),
         2020: ("Address", "GrossArea_sf", "SiteEUI_kBTU_sf", "EnergyStarScore", "GHGEmissions_MTCO2e"),
         2021: ("Address", "Gross_Area_sf", "Site_EUI_kBtuft2", "ENERGY_STAR_Score", "GHG_Emissions_MTCO2e"),
         2022: ("addr1", "Gross_Ar_1", "Site_EUI_k", "ENERGY_STA", "GHG_Emissi"),
         2023: ("Building_Address", "Reported_Gross_Floor_Area__Sq_F", "Site_EUI__Energy_Use_Intensity_", "Energy_Star_Score", "Estimated_Total_GHG_Emissions__")}
bm, bmiss = [], []
for y, cols in BERDO.items():
    t = f"public_berdo_schools_{y}"
    absent = [c for c in cols if c not in COLS.get(t, [])]
    if absent:
        bmiss.append(f"{y}: expected columns absent {absent}")
        continue
    a, g, e, es, gh = cols
    n = con.execute(f'select count(*) from "{t}"').fetchone()[0]
    keys = {addr_key(r[0]) for r in con.execute(f'select "{a}" from "{t}"')}
    cov = sum(1 for b in bids if bkeys[b] in keys)
    eui = [num(r[0]) for r in con.execute(f'select "{e}" from "{t}"')]
    ghg = [num(r[0]) for r in con.execute(f'select "{gh}" from "{t}"')]
    gsf = [num(r[0]) for r in con.execute(f'select "{g}" from "{t}"')]
    ok = [x for x in eui if x]
    inten = sorted(h / s for h, s in zip(ghg, gsf) if h and s)
    bm.append(f"{y}: {n} rows, {cov} master buildings by address; EUI numeric in {len(ok)} (median {statistics.median(ok) if ok else 'n/a'}); "
              f"GHG per sq ft median {statistics.median(inten) if inten else float('nan'):.4f} [{a}, {g}, {e}, {es}, {gh}]")
check("E8", "BERDO 2017-2023: column map and comparability", "FAIL" if bmiss else "INFO",
      "Five core fields located in every year despite the renames. Compare the 'GHG per sq ft' medians: a jump of about 1,000x "
      "between years means the unit changed (metric tons vs kilograms), so a multi-year emissions trend needs rescaling.", bmiss + bm, cap=8)

# =====================================================================================
# report
# =====================================================================================
RESULTS.sort(key=lambda r: (r["id"][0], int(r["id"][1:])))
W = {"PASS": "PASS", "INFO": "INFO", "WARN": "WARN", "FAIL": "FAIL"}
tally = Counter(r["status"] for r in RESULTS)
print(f"database: {DB}")
print(f"{len(RESULTS)} checks: " + ", ".join(f"{tally[s]} {s}" for s in ("FAIL", "WARN", "INFO", "PASS")))
print()
for r in RESULTS:
    print(f"[{W[r['status']]}] {r['id']:<4} {r['title']}")
    print(f"       {r['detail']}")
    for e in r["examples"]:
        print(f"         - {e[:400]}")
if args.md:
    out = [f"# Stress test raw results ({date.today().isoformat()})", "",
           f"{len(RESULTS)} checks: " + ", ".join(f"{tally[s]} {s}" for s in ("FAIL", "WARN", "INFO", "PASS")), "",
           "| | Check | Result |", "|---|---|---|"]
    out += [f"| {r['id']} | {r['title']} | {r['status']} |" for r in RESULTS]
    for r in RESULTS:
        out += ["", f"## {r['id']} {r['title']}: {r['status']}", "", r["detail"], ""]
        out += [f"- `{e[:600]}`" for e in r["examples"]]
    if A3_ALL:
        out += ["", "## Appendix: all columns with non-numeric values (A3)", ""] + [f"- `{x}`" for x in A3_ALL]
    Path(args.md).write_text("\n".join(out) + "\n")
    print(f"\nwrote {args.md}")
sys.exit(1 if tally["FAIL"] else 0)
