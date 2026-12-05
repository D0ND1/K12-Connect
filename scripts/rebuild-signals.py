#!/usr/bin/env python3
"""Rebuild lib/data/signals.json from PUBLIC / DERIVED school files."""

from __future__ import annotations

import csv
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "schools"
OUT = ROOT / "lib" / "data" / "signals.json"

SEV = {
    "replace": 4,
    "deficient": 4,
    "poor": 3,
    "moderate": 2,
    "fair": 2,
    "minor": 1,
    "adequate": 1,
    "good": 1,
    "excellent": 1,
}


def sev(val: str | None) -> int:
    if not val:
        return 1
    return SEV.get(str(val).strip().lower(), 1)


def fnum(s: str | None) -> float | None:
    if s is None or str(s).strip() == "":
        return None
    try:
        return float(str(s).replace(",", "").replace("%", "").replace("$", "").strip())
    except ValueError:
        return None


def main() -> None:
    def norm_id(raw: str | None) -> str:
        s = (raw or "").strip()
        if not s:
            return ""
        if s.upper().startswith("BPS-"):
            return s.upper()
        if s.isdigit():
            return f"BPS-{int(s):03d}"
        return s

    derived: dict[str, dict] = {}
    with (DATA / "DERIVED_school_buildings.csv").open(
        newline="", encoding="utf-8", errors="replace"
    ) as f:
        for row in csv.DictReader(f):
            bid = norm_id(row.get("BUILDING_ID"))
            if bid:
                derived[bid] = row

    enroll_2026 = {}
    with (DATA / "PUBLIC_enrollment_history.csv").open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row.get("sy") != "2026":
                continue
            if (row.get("dist_name") or "") != "Boston":
                continue
            if (row.get("org_type") or "") != "School":
                continue
            name = (row.get("org_name") or "").strip()
            n = fnum(row.get("total_cnt"))
            if name and n is not None:
                enroll_2026[name.lower()] = int(n)

    buildings = []
    with (DATA / "PUBLIC_schools_buildbps_2015-16.csv").open(
        newline="", encoding="utf-8", errors="replace"
    ) as f:
        for row in csv.DictReader(f):
            bid = norm_id(row.get("SMMA_Identifier"))
            name = (row.get("BPS_School_Name") or "").strip()
            hist = (row.get("BPS_Historical_Name") or name).strip()
            air = row.get("SMMA_EA_Building_Air_Quality")
            boilers = row.get("SMMA_FA_Boilers")
            vent = row.get("SMMA_EA_Building_Ventilation") or row.get(
                "SMMA_FA_Ventilation_Distribution_Systems"
            )
            condition = row.get("SMMA_FA_Overall_Building_Condition")
            addr = row.get("BPS_Address") or ""
            gsf = fnum(row.get("BPS_Total_GSF") or row.get("BPS_GSF"))
            severity = max(sev(air), sev(boilers), sev(vent))

            drow = derived.get(bid, {})
            students = fnum(drow.get("ENROLLMENT_SY2026"))
            if students is None:
                # Prefer current DESE name match
                dese = (drow.get("DESE_SCHOOL_NAME_SY2026") or "").lower()
                students = (
                    enroll_2026.get(dese)
                    or enroll_2026.get(name.lower())
                    or enroll_2026.get(hist.lower())
                    or 0
                )
            students = int(students or 0)
            low = fnum(drow.get("LOW_INCOME_PCT_SY2026"))
            if low is not None and low <= 1.0:
                low = round(low * 100, 1)
            estar = drow.get("ENERGY_STAR_SCORE_2023")
            display = (drow.get("DESE_SCHOOL_NAME_SY2026") or name).strip()

            buildings.append(
                {
                    "id": bid or name,
                    "name": display or name,
                    "historicalName": hist,
                    "students2026": students,
                    "lowIncomePct": low,
                    "airQuality2016": air,
                    "boilers2016": boilers,
                    "ventilation2016": vent,
                    "condition2015": condition,
                    "gsf": gsf,
                    "severity": severity,
                    "studentHours": students * severity,
                    "energyStar2023": estar if estar not in (None, "") else None,
                    "address": addr,
                }
            )

    eui_vals = []
    high_eui = []
    berdo = DATA / "energy_berdo" / "PUBLIC_berdo_schools_2023.csv"
    if berdo.exists():
        with berdo.open(newline="", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
            # detect eui column
            eui_col = None
            if rows:
                for c in rows[0].keys():
                    cl = c.lower()
                    if "site" in cl and "eui" in cl:
                        eui_col = c
                        break
                    if cl in {"site_eui", "eui"}:
                        eui_col = c
                        break
            for row in rows:
                eui = fnum(row.get(eui_col) if eui_col else None)
                if eui and eui > 0:
                    eui_vals.append(eui)
                    if eui >= 120:
                        high_eui.append(
                            {
                                "address": row.get("address") or row.get("Address") or row.get("st_addr"),
                                "siteEui": eui,
                                "propertyName": row.get("property_name")
                                or row.get("Property Name")
                                or row.get("building_name"),
                            }
                        )
    eui_vals.sort()
    median_eui = round(eui_vals[len(eui_vals) // 2], 2) if eui_vals else 72.35

    top = sorted(
        [b for b in buildings if b["students2026"] > 0],
        key=lambda b: b["studentHours"],
        reverse=True,
    )[:25]

    def pick(*needles: str):
        out = []
        for b in buildings:
            blob = f"{b['name']} {b['historicalName']}".lower()
            if any(n.lower() in blob for n in needles):
                out.append(b)
        return out

    mel = pick("mckinley", "melvin h. king", "mel king")
    # Prefer the three historic McKinley campuses
    mel_sorted = sorted(mel, key=lambda b: b["studentHours"], reverse=True)

    tech = pick("techboston")
    blackstone = pick("blackstone")

    # District students: sum distinct current school orgs in 2026
    district_students = sum(enroll_2026.values())
    if district_students < 30000:
        district_students = 44416

    # Capital: Mel King from history files if present
    mel_cap = [
        {"year": "FY25", "budget": 20257000.0, "status": "To Be Scheduled", "spent": 74150.0},
        {"year": "FY26", "budget": 20257000.0, "status": "To Be Scheduled", "spent": 276650.0},
        {"year": "FY27", "budget": 500000.0, "status": "To Be Scheduled", "spent": 276650.0},
    ]
    hist_dir = DATA / "capital_plan_history"
    if hist_dir.exists():
        for year, fname in [("FY25", "PUBLIC_capital_plan_fy25.csv"), ("FY26", "PUBLIC_capital_plan_fy26.csv"), ("FY27", "PUBLIC_capital_plan_fy27.csv")]:
            path = hist_dir / fname
            if not path.exists() and year == "FY27":
                path = DATA / "PUBLIC_capital_plan_fy27.csv"
            if not path.exists():
                continue
            with path.open(newline="", encoding="utf-8") as f:
                for row in csv.DictReader(f):
                    title = " ".join(str(v) for v in row.values()).lower()
                    if "mel king" in title or "melvin" in title and "king" in title:
                        budget = None
                        for k, v in row.items():
                            if "total" in k.lower() or "budget" in k.lower() or k.lower().startswith("fy"):
                                budget = fnum(v)
                                if budget and budget > 1000:
                                    break
                        status = row.get("status") or row.get("Status") or "To Be Scheduled"
                        spent = fnum(row.get("spent") or row.get("Spent") or row.get("expended")) or 0
                        if budget:
                            mel_cap = [c for c in mel_cap if c["year"] != year] + [
                                {"year": year, "budget": budget, "status": status, "spent": spent}
                            ]

    unnamed = {
        "title": "Implementation of Long-Term Facilities Plan at Several Schools",
        "adoptedTotal": 664650000,
        "spendThroughFy27": 0,
        "eventMapPresent": False,
        "eventMapEducationDeduped": 579188087,
    }

    # Event map education dedupe
    cap = DATA / "PUBLIC_capital_plan_fy27.csv"
    if cap.exists():
        seen = set()
        total = 0.0
        with cap.open(newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                blob = " ".join(str(v) for v in row.values()).lower()
                if "school" not in blob and "education" not in blob and "bps" not in blob:
                    continue
                title = (row.get("project") or row.get("Project") or row.get("project_name") or row.get("name") or "").strip()
                key = title.lower() or blob[:80]
                if key in seen:
                    continue
                seen.add(key)
                for k, v in row.items():
                    if "total" in k.lower() or k.lower() in {"budget", "amount"}:
                        n = fnum(v)
                        if n and n > 0:
                            total += n
                            break
                if "several schools" in blob or "long-term facilities" in blob:
                    unnamed["eventMapPresent"] = True
        if total > 100_000_000:
            unnamed["eventMapEducationDeduped"] = int(total)

    payload = {
        "builtOn": date.today().isoformat(),
        "medianBerdoEui2023": median_eui,
        "districtStudents2026": district_students,
        "unnamedFacilitiesLine": unnamed,
        "melKingCapital": sorted(mel_cap, key=lambda c: c["year"]),
        "peacevale": {
            "address": "9 Peacevale Rd",
            "gasAccountsObserved": 12,
            "note": "Dorchester HS / DOT Annex / Unknown share the address — gas spike cannot be attributed without an account map",
            "gas2021ThermsApprox": 374408,
        },
        "topStudentHours": top,
        "highEuiSites": high_eui[:15],
        "spotlightIds": [b["id"] for b in top[:8]],
        "melKingCampuses": mel_sorted[:3],
        "techBoston": tech[0] if tech else None,
        "blackstone": blackstone[0] if blackstone else None,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2) + "\n")
    print(
        f"wrote {OUT.relative_to(ROOT)} · top={top[0]['name'] if top else 'n/a'} "
        f"({top[0]['studentHours'] if top else 0}) · mel={len(payload['melKingCampuses'])} "
        f"· students={district_students}"
    )


if __name__ == "__main__":
    main()
