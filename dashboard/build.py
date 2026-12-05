#!/usr/bin/env python3
"""Build dashboard/index.html from data/schools/schools.sqlite. Stdlib only.

Run:  python3 dashboard/build.py
"""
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
DATA = HERE.parent / "data" / "schools"
DB = DATA / "schools.sqlite"

con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
con.row_factory = sqlite3.Row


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
        return int(v) if v == int(v) else v
    except ValueError:
        return None


def addr_key(s):
    """'165 Webster St East Boston' -> '165 webster' (naive house number + first street word)."""
    m = re.match(r"\s*(\d+)[-\d]*\s+([A-Za-z]+)", s or "")
    return f"{m.group(1)} {m.group(2).lower()}" if m else None


def meters(lat1, lon1, lat2, lon2):
    dy = (lat1 - lat2) * 111_320
    dx = (lon1 - lon2) * 111_320 * math.cos(math.radians(lat1))
    return math.hypot(dx, dy)


# ---------------------------------------------------------------- master table
master = rows("select * from derived_school_buildings")
B = {m["BUILDING_ID"]: m for m in master}
N = len(master)
code_count = Counter(m["DESE_SCHOOL_CODE"] for m in master if m["DESE_SCHOOL_CODE"])
codes = set(code_count)
bkeys = {m["BUILDING_ID"]: addr_key(m["ADDRESS"]) for m in master}

attrs = {r["BUILDING_ID"]: r for r in rows("select * from simulated_building_attributes")}

systems = defaultdict(list)
for r in rows("select * from simulated_building_systems"):
    systems[r["BUILDING_ID"]].append({
        "system": r["SYSTEM"], "group": r["SYSTEM_GROUP"],
        "install": num(r["INSTALL_OR_LAST_REPLACED"]), "life": num(r["EXPECTED_LIFE_YRS"]),
        "cond": num(r["CONDITION_1_TO_5"]), "label": r["CONDITION_LABEL"],
        "deficiency": r["DEFICIENCY"] or "", "repair": num(r["REPAIR_COST_USD"]) or 0,
        "replace": num(r["REPLACEMENT_COST_USD"]) or 0, "urgency": r["URGENCY"] or "",
        "by": r["ASSESSED_BY"], "basis": r["CONDITION_BASIS"],
    })

options = defaultdict(list)
for r in rows("select * from simulated_cost_options"):
    options[r["BUILDING_ID"]].append({
        "option": r["OPTION"], "lo": num(r["COST_LOW_USD"]), "hi": num(r["COST_HIGH_USD"]),
        "ylo": num(r["DURATION_YEARS_LOW"]), "yhi": num(r["DURATION_YEARS_HIGH"]),
        "msba": r["MSBA_PATH"],
    })

# ---------------------------------------------------------------- enrollment
enr = defaultdict(list)
district = []
for r in rows("select sy, org_code, org_type, total_cnt from public_enrollment_history order by sy"):
    t = num(r["total_cnt"])
    if t is None:
        continue
    if r["org_type"] == "District":
        district.append([num(r["sy"]), t])
    elif r["org_code"] in codes:
        enr[r["org_code"]].append([num(r["sy"]), t])
enr_codes_all = {r["org_code"] for r in rows("select distinct org_code from public_enrollment_history")}

proj = defaultdict(lambda: defaultdict(int))
for r in rows("select * from simulated_enrollment_projection"):
    proj[r["DESE_SCHOOL_CODE"]][num(r["SCHOOL_YEAR"])] += num(r["PROJECTED_ENROLLMENT"]) or 0
proj = {c: sorted(v.items()) for c, v in proj.items()}

# ---------------------------------------------------------------- work orders
months = [f"{y}-{m:02d}" for y in range(2021, 2027) for m in range(1, 13)]
months = [m for m in months if "2021-12" <= m <= "2026-11"]
midx = {m: i for i, m in enumerate(months)}
trades = [r["TRADE"] for r in rows("select TRADE, count(*) c from simulated_work_orders group by 1 order by c desc")]
wo = {}
trade_month = {t: [0] * len(months) for t in trades}
for r in rows("select * from simulated_work_orders order by DATE_OPENED"):
    b = r["BUILDING_ID"]
    w = wo.setdefault(b, {"n": 0, "trade": Counter(), "monthly": [0] * len(months), "open": 0,
                          "emergency": 0, "material": 0, "hours": 0, "days": [], "last12": 0,
                          "openList": []})
    w["n"] += 1
    w["trade"][r["TRADE"]] += 1
    mi = midx.get((r["DATE_OPENED"] or "")[:7])
    if mi is not None:
        w["monthly"][mi] += 1
        trade_month[r["TRADE"]][mi] += 1
        if mi >= len(months) - 12:
            w["last12"] += 1
    if r["PRIORITY"] == "Emergency":
        w["emergency"] += 1
    w["material"] += num(r["MATERIAL_COST_USD"]) or 0
    w["hours"] += num(r["LABOR_HOURS"]) or 0
    if r["STATUS"] != "Closed":
        w["open"] += 1
        w["openList"].append([r["DATE_OPENED"], r["TRADE"], r["PRIORITY"], r["STATUS"], r["DESCRIPTION"]])
    elif r["DATE_CLOSED"] and r["DATE_OPENED"]:
        try:
            w["days"].append((date.fromisoformat(r["DATE_CLOSED"]) - date.fromisoformat(r["DATE_OPENED"])).days)
        except ValueError:
            pass
for w in wo.values():
    w["trade"] = dict(w["trade"])
    w["medianDays"] = statistics.median(w["days"]) if w["days"] else None
    del w["days"]
    w["openList"] = w["openList"][-8:][::-1]
    w["material"] = round(w["material"])
    w["hours"] = round(w["hours"])

# ---------------------------------------------------------------- capital plans
CAP = {
    "FY24": ("public_capital_plan_fy24", "Department", "Project_Number", "Location", "Project_Title__", "Status", "Total_Budget", "Expended", "Latitude", "Longitude"),
    "FY25": ("public_capital_plan_fy25", "department", "project_number", "location", "project_title", "publish_status", "total_budget", "expended", "latitude", "longitude"),
    "FY26": ("public_capital_plan_fy26", "department", "project_number", "location", "project_title", "publish_status", "total_budget", "expended", "latitude", "longitude"),
    "FY27": ("public_capital_plan_fy27", "department", "project_number", "location", "project_title", "publish_status", "total_budget", "expended", "latitude", "longitude"),
}
projects = {}
cap_by_building = defaultdict(list)
cap_matched = defaultdict(set)
for fy, (t, dep, pn, loc, title, status, bud, exp, lat, lon) in CAP.items():
    for r in rows(f'select * from "{t}" where "{dep}" = ?', "Boston Public Schools"):
        p = projects.setdefault(r[pn], {"id": r[pn], "title": r[title], "budget": {}, "status": {}, "expended": {}, "locations": set()})
        p["title"] = r[title] or p["title"]
        p["budget"][fy] = max(p["budget"].get(fy, 0), num(r[bud]) or 0)
        p["expended"][fy] = max(p["expended"].get(fy, 0), num(r[exp]) or 0)
        p["status"][fy] = r[status]
        if r[loc]:
            p["locations"].add(r[loc])
        la, lo = num(r[lat]), num(r[lon])
        if la and lo:
            best = min(master, key=lambda m: meters(la, lo, float(m["LAT"]), float(m["LON"])))
            d = meters(la, lo, float(best["LAT"]), float(best["LON"]))
            if d <= 120:
                cap_matched[t].add(best["BUILDING_ID"])
                cap_by_building[best["BUILDING_ID"]].append({
                    "fy": fy, "id": r[pn], "title": r[title], "location": r[loc], "status": r[status],
                    "budget": num(r[bud]) or 0, "expended": num(r[exp]) or 0, "dist": round(d)})
fys = list(CAP)
proj_list = []
for p in projects.values():
    present = [f for f in fys if f in p["budget"]]
    first, last = present[0], present[-1]
    delta = p["budget"][last] - p["budget"][first]
    if last != "FY27":
        cls = "Not in FY27 plan (finished or dropped)"
    elif first == "FY27":
        cls = "New in FY27"
    elif delta > 0:
        cls = "Budget grew"
    elif delta < 0:
        cls = "Budget shrank"
    else:
        cls = "Unchanged"
    proj_list.append({"id": p["id"], "title": p["title"], "budget": p["budget"], "status": p["status"],
                      "expended": p["expended"].get(last, 0), "locations": sorted(p["locations"])[:6],
                      "nloc": len(p["locations"]), "cls": cls, "delta": delta})
proj_list.sort(key=lambda p: -abs(p["delta"]))

# ---------------------------------------------------------------- utility bills (naive address match)
util = defaultdict(lambda: defaultdict(float))
energy_keys = set()
for r in con.execute("select StreetAddress, substr(InvoiceDate,1,4) y, sum(TotalCost) c from public_energy_monthly_bps group by 1,2"):
    k = addr_key(r[0])
    if k:
        energy_keys.add(k)
        if r[1] and r[2]:
            util[k][int(r[1])] += r[2]
util = {k: sorted((y, round(c)) for y, c in v.items() if 2011 <= y <= 2026) for k, v in util.items()}

# ---------------------------------------------------------------- FCA reports
fca = {}
for p in sorted((DATA / "docs" / "SIMULATED_fca_reports").glob("*.pdf")):
    fca[p.name.split("_")[0]] = p.name

# ---------------------------------------------------------------- buildings payload
cap_by_code = defaultdict(int)
for m in master:
    if m["DESE_SCHOOL_CODE"]:
        cap_by_code[m["DESE_SCHOOL_CODE"]] += num(attrs.get(m["BUILDING_ID"], {}).get("DESIGN_CAPACITY_SIM")) or 0
buildings = []
for m in master:
    b = m["BUILDING_ID"]
    a = attrs.get(b, {})
    sy = systems.get(b, [])
    code = m["DESE_SCHOOL_CODE"] or None
    e26, cap = num(m["ENROLLMENT_SY2026"]), num(a.get("DESIGN_CAPACITY_SIM"))
    w = wo.get(b, {})
    buildings.append({
        "id": b, "name": m["SCHOOL_NAME_BUILDBPS"], "dese_name": m["DESE_SCHOOL_NAME_SY2026"],
        "address": m["ADDRESS"], "hood": m["NEIGHBORHOOD"], "lat": num(m["LAT"]), "lon": -abs(num(m["LON"])) if num(m["LON"]) else None,
        "type": m["TYPOLOGY"], "grades": m["GRADES_2015"], "year": num(m["YEAR_BUILT"]),
        "reno": num(m["MSBA_YEAR_RENOVATED"]), "gsf": num(m["TOTAL_GSF"]),
        "cond15": m["OVERALL_BUILDING_CONDITION_2015"], "site15": m["OVERALL_SITE_CONDITION_2015"],
        "edu15": m["EDUCATIONAL_ENVIRONMENT_OVERALL_2015"],
        "e15": num(m["ENROLLMENT_2015"]), "e26": e26, "li": num(m["LOW_INCOME_PCT_SY2026"]),
        "code": code, "shared": bool(code and code_count[code] > 1),
        "eui": num(m["SITE_EUI_KBTU_SF_2023"]), "estar": num(m["ENERGY_STAR_SCORE_2023"]),
        "berdo_method": m["BERDO_LINK_METHOD"],
        "cap": cap, "status": a.get("BUILDING_STATUS_SIM"), "fci": num(a.get("FCI_SIM")),
        "capSchool": cap_by_code.get(code) if code else cap,
        "util": round(e26 / cap_by_code[code], 3) if e26 and code and cap_by_code[code] else None,
        "lonFixed": bool(num(m["LON"]) and num(m["LON"]) > 0),
        "backlog": sum(s["repair"] for s in sy),
        "poor": sum(1 for s in sy if (s["cond"] or 0) >= 4),
        "immediate": sum(1 for s in sy if s["urgency"] == "Immediate"),
        "systems": sy, "options": options.get(b, []),
        "wo": w, "capital": cap_by_building.get(b, []),
        "utility": util.get(bkeys[b]), "fca": fca.get(b),
    })

# ---------------------------------------------------------------- inventory
dict_rows = {}
cur = None
for line in (DATA / "DATA_DICTIONARY.md").read_text().splitlines():
    if line.startswith("## "):
        cur = line[3:].strip()
    elif line.startswith("Rows:") and cur:
        dict_rows[cur.lower().removesuffix(".csv")] = int(line.split(":")[1].replace(",", ""))

bids = set(B)


def cov_building_id(t):
    return len({r[0] for r in con.execute(f'select distinct BUILDING_ID from "{t}"')} & bids)


def cov_addr(t):
    cols = [r[1] for r in con.execute(f'pragma table_info("{t}")')]
    col = next((c for c in ("Address", "FIRST_Addr", "addr1", "Building_Address", "StreetAddress") if c in cols), None)
    if not col:
        return None
    keys = {addr_key(r[0]) for r in con.execute(f'select distinct "{col}" from "{t}"')}
    return sum(1 for b in bids if bkeys[b] in keys)


META = {
    "derived_school_buildings": ("BUILDING_ID", "Master table", lambda t: N, None, ""),
    "simulated_building_attributes": ("BUILDING_ID", "Joins cleanly", cov_building_id, None, "Capacity, status, FCI."),
    "simulated_building_systems": ("BUILDING_ID", "Joins cleanly", cov_building_id, None, "18 systems per building."),
    "simulated_cost_options": ("BUILDING_ID", "Joins cleanly", cov_building_id, None, "4 options per building."),
    "simulated_work_orders": ("BUILDING_ID", "Joins cleanly", cov_building_id, "DATE_OPENED", ""),
    "simulated_enrollment_projection": ("DESE_SCHOOL_CODE", "Joins cleanly",
        lambda t: sum(1 for m in master if m["DESE_SCHOOL_CODE"] in proj), "SCHOOL_YEAR",
        "One row per grade band per year; sum bands for a school total."),
    "public_enrollment_history": ("org_code = DESE_SCHOOL_CODE", "Joins cleanly",
        lambda t: sum(1 for m in master if m["DESE_SCHOOL_CODE"] in enr_codes_all), "sy",
        "Includes closed schools and a District row."),
    "public_schools_buildbps_2015-16": ("SMMA_Identifier", "Joins cleanly",
        lambda t: len({"BPS-" + r[0] for r in con.execute(f'select SMMA_Identifier from "{t}"')} & bids), None,
        "~250 columns of 2015-16 ratings; only a handful are carried into the master table."),
    "public_schools_directory": ("SCHID = DESE_SCHOOL_CODE", "Joins cleanly",
        lambda t: sum(1 for m in master if m["DESE_SCHOOL_CODE"] in {r[0] for r in con.execute(f'select SCHID from "{t}"')}), None,
        "Current MassGIS locations."),
    "public_energy_monthly_bps": ("none (StreetAddress, SiteName)", "Needs address matching", cov_addr, "InvoiceDate",
        "Coverage shown is a naive house-number + street-word match. Mixed units per fuel (Therms, MMBTU, Mlbs, CF, CCF)."),
    "derived_msba_project_list": ("district code only", "Reference only", lambda t: None, None,
        "Statewide; 46 Boston rows. District and school share one column."),
}
for y in range(2017, 2024):
    META[f"public_berdo_schools_{y}"] = ("none (address)", "Needs address matching", cov_addr, None,
        "Column names change every year; includes charter and private schools."
        + (" 2023 is already joined into the master table." if y == 2023 else ""))
for fy, v in CAP.items():
    META[v[0]] = ("none (lat/lon, location text)", "Fuzzy match", lambda t: len(cap_matched[t]), None,
        "All city departments; filter to Boston Public Schools. Coverage = buildings within 120 m of a project pin. "
        "Many lines are district-wide programs with no location.")

tables = []
for (t,) in con.execute("select name from sqlite_master where type='table' order by 1"):
    cols = [r[1] for r in con.execute(f'pragma table_info("{t}")')]
    sel = ", ".join(f"sum(case when \"{c}\" is null or trim(\"{c}\")='' then 0 else 1 end)" for c in cols)
    r = con.execute(f'select count(*), {sel} from "{t}"').fetchone()
    n = r[0]
    fill = [round(v / n, 3) if n else 0 for v in r[1:]]
    key, verdict, covf, datecol, note = META.get(t, ("?", "Unclassified", lambda t: None, None, ""))
    rng = None
    if datecol:
        lo, hi = con.execute(f'select min("{datecol}"), max("{datecol}") from "{t}" where trim("{datecol}")<>\'\'').fetchone()
        rng = f"{str(lo)[:7]} to {str(hi)[:7]}"
    drow = dict_rows.get(t)
    tables.append({
        "name": t, "label": t.split("_")[0].upper(), "rows": n, "ncols": len(cols), "key": key,
        "verdict": verdict, "coverage": covf(t), "range": rng, "note": note,
        "fill": round(sum(fill) / len(fill), 3) if fill else None,
        "emptyCols": [c for c, f in zip(cols, fill) if f == 0],
        "sparseCols": [[c, f] for c, f in zip(cols, fill) if 0 < f < 0.5][:12],
        "dictRows": drow if drow is not None and drow != n else None,
    })

csv_only = []
for p in sorted((DATA / "statewide").glob("*.csv")):
    with p.open(newline="", encoding="utf-8", errors="replace") as f:
        rd = csv.reader(f)
        ncols = len(next(rd))
        n = sum(1 for _ in rd)
    csv_only.append({"name": f"statewide/{p.name}", "rows": n, "ncols": ncols, "mb": round(p.stat().st_size / 1e6, 1)})

docs = []
for d in sorted({p.parent for p in DATA.rglob("*.pdf")}):
    ps = list(d.glob("*.pdf"))
    rel = str(d.relative_to(DATA))
    docs.append({"folder": rel, "n": len(ps), "mb": round(sum(p.stat().st_size for p in ps) / 1e6, 1),
                 "label": "SIMULATED" if "SIMULATED" in rel else "PUBLIC",
                 "examples": [p.name for p in sorted(ps)[:3]]})

# ---------------------------------------------------------------- signals
hood = defaultdict(lambda: [0, 0])
seen = set()
for b in buildings:
    if b["e15"] and b["e26"] and b["code"] not in seen:
        seen.add(b["code"])
        hood[b["hood"]][0] += b["e15"]
        hood[b["hood"]][1] += b["e26"]
hood = sorted(([h, a, c] for h, (a, c) in hood.items()), key=lambda x: (x[2] - x[1]) / x[1])

context = json.loads((DATA / "SIMULATED_district_context.json").read_text())

payload = {
    "built": date.today().isoformat(), "n": N, "months": months, "trades": trades,
    "tradeMonth": trade_month, "buildings": buildings, "enr": enr, "proj": proj, "district": district,
    "tables": tables, "csvOnly": csv_only, "docs": docs, "projects": proj_list, "fys": fys,
    "hood": hood, "context": context,
}

html = (HERE / "template.html").read_text()
blob = json.dumps(payload, separators=(",", ":")).replace("</", "<\\/")
out = HERE / "index.html"
out.write_text(html.replace("/*__DATA__*/null", blob))

# ---------------------------------------------------------------- report
print(f"buildings            {N}")
print(f"system rows          {sum(len(v) for v in systems.values())}")
print(f"work orders          {sum(w['n'] for w in wo.values())}")
print(f"cost options         {sum(len(v) for v in options.values())}")
print(f"BPS capital projects {len(proj_list)}  (FY24-FY27, by project number)")
print("join coverage (buildings matched of %d):" % N)
for t in tables:
    if t["coverage"] is not None:
        print(f"  {t['name']:<36} {t['coverage']:>4}  via {t['key']}")
for t in tables:
    if t["dictRows"]:
        print(f"  note: {t['name']} has {t['rows']} rows in sqlite, {t['dictRows']} in DATA_DICTIONARY.md")
print(f"wrote {out}  ({out.stat().st_size/1e6:.2f} MB)")
if N != 141:
    sys.exit("unexpected building count")
