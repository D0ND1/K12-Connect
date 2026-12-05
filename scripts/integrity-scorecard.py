#!/usr/bin/env python3
"""Integrity scorecard for the running K12-Connect app.

Headline: claim fidelity. Every fact the desk shows (a budget change, a student
count, a condition score, a meter count, a "finished" label) is re-derived from
schools.sqlite and marked as holding or not. Dataset scores are supporting.

Read-only. Needs the app running:

    python3 checks/app_scorecard.py [--app http://localhost:3847] [--db PATH] [--out checks/app-scorecard.md]
"""
import argparse
import json
import math
import re
import sqlite3
import urllib.request
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("--app", default="http://localhost:3847")
ap.add_argument("--db", default=str(HERE.parent / "data" / "schools" / "schools.sqlite"))
ap.add_argument("--out", default=str(HERE / "app-scorecard.md"))
ap.add_argument("--json", help="also write the scorecard as JSON")
ap.add_argument("--page", help="integrity.html to refresh: its embedded scorecard-data block is rewritten")
args = ap.parse_args()

WRONG_SITE_M = 300  # a school more than this far from the building is "somewhere else"
SEV = {"replace": 4, "deficient": 4, "poor": 3, "moderate": 2, "fair": 2}  # the app's own map; anything else is 1
CLOSURES = {  # desk transition title fragment -> DESE school name
    "Charlestown High": "Charlestown High School",
    "Greater Egleston": "Greater Egleston High School",
    "East Boston EEC": "East Boston Early Education Center",
}

db = sqlite3.connect(f"file:{args.db}?mode=ro", uri=True)
db.row_factory = sqlite3.Row


def api(path):
    with urllib.request.urlopen(args.app + path, timeout=300) as r:
        return json.load(r)


def num(v):
    try:
        return float(str(v).replace(",", "").replace("$", ""))
    except (TypeError, ValueError):
        return None


def metres(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 6371000 * 2 * math.asin(math.sqrt(a))


# ---------- ground truth from the database ----------
dese = {r["org_code"]: (r["org_name"], int(float(r["total_cnt"]))) for r in db.execute(
    "select org_code, org_name, total_cnt from public_enrollment_history "
    "where sy='2026' and dist_name='Boston' and org_type='School'")}
dese_by_name = {name: n for name, n in dese.values()}
DISTRICT = sum(n for _, n in dese.values())
gis = {r["SCHID"]: r for r in db.execute("select * from public_schools_directory")}
master = {r["BUILDING_ID"]: r for r in db.execute("select * from derived_school_buildings")}

GENERIC = {"school", "elementary", "academy", "high", "middle", "upper", "lower", "boston", "public", "pilot",
           "innovation", "early", "learning", "center", "education"}


def name_words(x):
    return {w for w in re.findall(r"[a-z]{4,}", (x or "").lower())} - GENERIC


def addr_key(s):
    m = re.match(r"\s*(\d+)[-\d]*\s+([A-Za-z]+)", s or "")
    return f"{m.group(1)} {m.group(2).lower()}" if m else None


# Same rule as checks/stress_test.py C4: a building is a wrong site when its school is
# elsewhere, unless it is a named second campus of a school that is at another master building.
dist_to, near_code = {}, defaultdict(list)
for bid, m in master.items():
    code, g = m["DESE_SCHOOL_CODE"], gis.get(m["DESE_SCHOOL_CODE"])
    if code in dese and g and num(m["LAT"]) and num(g["LAT"]) and num(m["ENROLLMENT_SY2026"]):
        d = metres(num(m["LAT"]), -abs(num(m["LON"])), num(g["LAT"]), -abs(num(g["LON"])))
        dist_to[bid] = d
        if d <= WRONG_SITE_M or addr_key(g["ADDRESS"]) == addr_key(m["ADDRESS"]):
            near_code[code].append(bid)
wrong_site = {}  # building id -> metres to where the school really is
for bid, d in dist_to.items():
    m = master[bid]
    code = m["DESE_SCHOOL_CODE"]
    if bid in near_code[code]:
        continue
    second_campus = near_code[code] and name_words(m["SCHOOL_NAME_BUILDBPS"]) & name_words(gis[code]["NAME"])
    if not second_campus:
        wrong_site[bid] = d

true_sev = {}  # severity under a join that keeps lettered ids (BPS-110A)
for r in db.execute(
        "select d.BUILDING_ID id, b.SMMA_FA_Boilers bo, b.SMMA_EA_Building_Air_Quality ai, b.SMMA_EA_Building_Ventilation ve, "
        "b.SMMA_Identifier sid from derived_school_buildings d "
        "left join \"public_schools_buildbps_2015-16\" b on d.BUILDING_ID = 'BPS-' || b.SMMA_Identifier"):
    labels = [r["bo"], r["ai"], r["ve"]]
    true_sev[r["id"]] = (max(SEV.get((x or "").strip().lower(), 1) for x in labels), any(labels))

# ---------- what the app says ----------
b = api("/api/buildings")
buildings = b.get("buildings") or next(v for v in b.values() if isinstance(v, list))
app_b = {x["id"]: x for x in buildings}
desk = api("/api/desk")
desk = desk.get("desk", desk)
slips = {s["claim"]["claimId"]: s for s in api("/api/slips")["slips"]}
health = api("/api/health")

facts = defaultdict(list)  # kind -> [(ok, text)]


def fact(kind, ok, text):
    facts[kind].append((bool(ok), text))


for lane, items in desk["lanes"].items():
    for it in items:
        bid, title = it.get("buildingId"), it["title"]
        slip = next((slips[c] for c in it.get("claimIds", []) if c in slips), None)

        if lane in ("collapse", "grow") and slip:
            a, c = slip["matchedTitles"]
            same = a.strip().lower() == c.strip().lower()
            fact("Budget change is one project", same,
                 f"{lane}: “{c}” compared with “{a}” ({it['subtitle']})")

        if lane == "finished" and slip:
            fact("“Finished” project was in construction", slip.get("statusFrom") == "In Construction",
                 f"{title}: last status “{slip.get('statusFrom')}”")

        if lane == "transition":
            key = next((k for k in CLOSURES if k in title), None)
            real = dese_by_name.get(CLOSURES.get(key, ""))
            fact("Student count matches DESE", real == it["students"],
                 f"{title}: desk {it['students']}, DESE {real}")
        elif bid and it.get("students"):
            code = master[bid]["DESE_SCHOOL_CODE"]
            real = dese.get(code, (None, None))[1]
            ok = real == it["students"] and bid not in wrong_site
            why = f"desk {it['students']}, DESE {real} for {dese.get(code, ('?',))[0]}"
            if bid in wrong_site:
                why += f"; that school is {wrong_site[bid] / 1000:.1f} km from {bid}"
            fact("Student count matches DESE", ok, f"{lane}: {title} — {why}")

        if bid and bid in app_b:
            got, (want, has) = app_b[bid].get("severity"), true_sev[bid]
            fact("Condition score uses the building's record", got == want and has,
                 f"{lane}: {title} ({bid}) — desk severity {got}, BuildBPS gives {want if has else 'no record'}")

        if lane == "meter_hold":
            m = re.search(r"gas=(\d+) utility=(\d+)", it["subtitle"])
            g_app, u_app = int(m.group(1)), int(m.group(2))
            addr = master[bid]["ADDRESS"]
            number = re.match(r"\s*(\d+)", addr).group(1)
            frag = api(f"/api/meter?buildingId={bid}")
            frag = (frag.get("accountMap") or frag.get("meter") or frag).get("addressQuery", "")
            r = db.execute(
                "select count(distinct AccountNumber) u, count(distinct case when lower(EnergyTypeName) like '%gas%' "
                "then AccountNumber end) g from public_energy_monthly_bps where StreetAddress like ? and StreetAddress like ?",
                (f"%{frag}%", f"{number} %")).fetchone()
            fact("Meter count is this address only", u_app > 0 and (r["g"], r["u"]) == (g_app, u_app),
                 f"{title} ({addr.split(',')[0]}): desk gas={g_app} utility={u_app}; at number {number}: gas={r['g']} utility={r['u']}")

# desk-wide totals
fact("Desk total matches its source", desk["stats"]["students"] == DISTRICT,
     f"students: desk {desk['stats']['students']:,}, DESE district {DISTRICT:,}")
seen, by_project = set(), 0.0
for r in db.execute("select project_number, total_budget from public_capital_plan_fy27 where department='Boston Public Schools'"):
    if r["project_number"] not in seen:
        seen.add(r["project_number"])
        by_project += num(r["total_budget"]) or 0
app_cap = health["warehouse"]["educationMapDeduped"]
fact("Desk total matches its source", abs(app_cap - by_project) < 1,
     f"FY27 school capital: app ${app_cap:,.0f}, one budget per BPS project number ${by_project:,.0f}")

# ---------- supporting scores ----------
occupied = [x for x in buildings if (x.get("students2026") or 0) > 0]
roster_site = sum(1 for x in occupied if x["id"] not in wrong_site)
roster_sev = sum(1 for x in buildings if x.get("severity") == true_sev[x["id"]][0])
right_codes = {master[x["id"]]["DESE_SCHOOL_CODE"] for x in occupied if x["id"] not in wrong_site}
placed = sum(dese[c][1] for c in right_codes if c in dese)
naive = sum(x["students2026"] for x in occupied)
fy27_rows = sum(num(r[0]) or 0 for r in db.execute(
    "select total_budget from public_capital_plan_fy27 where department='Boston Public Schools'"))
with_energy = sum(1 for m in master.values() if num(m["SITE_EUI_KBTU_SF_2023"]))
with_cond = sum(1 for _, has in true_sev.values() if has)

# ---------- report ----------
def pct(a, n):
    return f"{100 * a / n:.0f}%" if n else "n/a"


L = ["# K12-Connect integrity scorecard", "",
     f"App `{args.app}`, checked against `schools.sqlite`. Read-only. "
     "A fact counts only if it could be re-derived from the database; figures with no source in the data are listed at the end, unscored.", ""]
total_ok = sum(ok for v in facts.values() for ok, _ in v)
total_n = sum(len(v) for v in facts.values())
worst = min(facts, key=lambda k: sum(ok for ok, _ in facts[k]) / len(facts[k]))
L += ["## Headline: claim fidelity", "",
      f"**{total_ok} of {total_n} facts on the desk hold ({pct(total_ok, total_n)}).** "
      f"Weakest kind: {worst.lower()}, {sum(ok for ok, _ in facts[worst])} of {len(facts[worst])}.", "",
      "| Kind of fact | Holds | Score |", "|---|---:|---:|"]
for k, v in sorted(facts.items(), key=lambda kv: sum(ok for ok, _ in kv[1]) / len(kv[1])):
    L.append(f"| {k} | {sum(ok for ok, _ in v)} of {len(v)} | {pct(sum(ok for ok, _ in v), len(v))} |")
L += ["", "## Supporting scores", "", "| Score | Measure | Value |", "|---|---|---:|",
      f"| Roster placement | Occupied buildings carrying the school that is actually there | {roster_site} of {len(occupied)} ({pct(roster_site, len(occupied))}) |",
      f"| Roster condition | Buildings whose severity matches their BuildBPS record | {roster_sev} of {len(buildings)} ({pct(roster_sev, len(buildings))}) |",
      f"| Student placement | Students on a building their school is actually at | {placed:,} of {DISTRICT:,} ({pct(placed, DISTRICT)}) |",
      f"| Enrollment reconciliation | DESE total ÷ sum of building rows | {DISTRICT:,} ÷ {naive:,} ({pct(DISTRICT, naive)}) |",
      f"| FY27 capital reconciliation | One budget per project ÷ sum of map rows | ${by_project / 1e6:,.1f}M ÷ ${fy27_rows / 1e6:,.1f}M ({pct(by_project, fy27_rows)}) |",
      f"| Energy coverage | Buildings with a 2023 site energy figure | {with_energy} of {len(master)} ({pct(with_energy, len(master))}) |",
      f"| Condition coverage | Buildings with any BuildBPS air, boiler or ventilation rating | {with_cond} of {len(master)} ({pct(with_cond, len(master))}) |",
      "", "## Facts that do not hold", ""]
for k, v in facts.items():
    bad = [t for ok, t in v if not ok]
    if bad:
        L += [f"**{k}**", ""] + [f"- {t}" for t in bad] + [""]
L += ["## Not scored", "",
      f"- The unnamed facilities line, ${desk['stats']['unnamedTotal']:,}, is cited to an adopted-budget PDF that is not in the dataset, so it cannot be re-derived here.",
      "- Calendar urgency and the Pareto shortlist rest on hand-entered events. They were reviewed by hand, not by this script.", ""]

Path(args.out).write_text("\n".join(L))
print("\n".join(L))

if args.json or args.page:
    import datetime
    HELP = {
        "Budget change is one project": "When the desk says a budget collapsed or grew, both numbers are the same project.",
        "Student count matches DESE": "The students shown on an item are the state's count for the school that is really at that building.",
        "Condition score uses the building's record": "The severity shown comes from that building's own 2015-16 survey record.",
        "Meter count is this address only": "Utility accounts counted for a building are at its own street number.",
        "\u201cFinished\u201d project was in construction": "A project labelled finished was last listed as in construction.",
        "Desk total matches its source": "Desk-wide totals equal the figure in the source they are drawn from.",
    }
    order = sorted(facts.items(), key=lambda kv: sum(ok for ok, _ in kv[1]) / len(kv[1]))
    payload = json.dumps({
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "warehouseVersion": health["warehouse"].get("version"),
        "holds": total_ok, "checked": total_n,
        "kinds": [{"name": k, "help": HELP.get(k, ""), "holds": sum(ok for ok, _ in v), "checked": len(v),
                   "fails": [t for ok, t in v if not ok]} for k, v in order],
        "supporting": [
            {"name": "Buildings with the right school", "holds": roster_site, "of": len(occupied),
             "help": "Occupied buildings carrying the school that is actually there."},
            {"name": "Students on the right building", "holds": placed, "of": DISTRICT,
             "help": "Students attached to a building their school really occupies."},
            {"name": "Condition scores across all buildings", "holds": roster_sev, "of": len(buildings),
             "help": "Buildings whose severity matches their survey record."},
            {"name": "Enrollment adds up", "holds": DISTRICT, "of": naive,
             "help": "State district total against the sum of building rows. Below 100% means students are counted twice."},
            {"name": "Buildings with an energy record", "holds": with_energy, "of": len(master),
             "help": "Buildings with a 2023 site energy figure."},
        ],
        "notScored": [
            f"The unnamed facilities line, ${desk['stats']['unnamedTotal']:,}, is cited to an adopted-budget PDF that is not in the dataset, so it cannot be re-derived.",
            "Calendar urgency and the Pareto shortlist rest on hand-entered events and are not checked by the script.",
        ],
    }, indent=1, ensure_ascii=False)
    if args.json:
        Path(args.json).write_text(payload)
    if args.page:
        html = Path(args.page).read_text()
        block = re.compile(r'(<script id="scorecard-data" type="application/json">).*?(</script>)', re.S)
        assert block.search(html), "scorecard-data block not found in page"
        safe = payload.replace("</", "<\\/")
        Path(args.page).write_text(block.sub(lambda m: m.group(1) + safe + m.group(2), html))
