# BRIEF

**Promise. Kids. Meter.**  
One school brief that refuses to rank before it checks all three.

BRIEF is the Schools product for K12-Connect. It blends three ideas that alone are thin — and together catch what every ranker misses:

1. **Promise Ledger** — what Boston already assessed, voted, or budgeted vs what still has a name and a year  
2. **Student-Hours Lost** — enrollment × documented system severity, so a bad building with 2,000 kids outranks a bad building with 80 *on that measure*, without erasing equity calendars  
3. **Bills-as-Sensor** — BERDO / utility signals as early warning **after** account→building is honest  

The pin case is **Mel King**. Not because it tops a list — because all three lenses fire at once: a collapsed capital line, 80 students at 91.3% low income with a December MSBA window, and a Core SOI that already claims obsolete systems.

---

## Why this is not another useless board

| Thin idea alone | What BRIEF does with it |
| --- | --- |
| “Name the money” / $664.65M unnamed line | District **Promise** support — not the whole product. Proves maps drop money with no school. |
| Condition / FCI ranker | Replaced by **Kids × severity (student-hours)** plus equity and decision windows. Latin leads student-hours; Mel King still leads the brief. |
| Energy dashboard | **Meter** is a corroborating lens with hard rules: multi-account addresses stay Check/Holds; ARP ≠ boilers; never lead with TechBoston gas. |

Judges score **owner impact, real data, creativity, government adoptability**. BRIEF earns them by shipping one ask a real desk can answer — with sources — not a score.

---

## How to read a case

Every building/district card shows three panels:

| Lens | Gap | Check | Holds |
| --- | --- | --- | --- |
| **Promise** | Need / vote / budget without a named path | Path exists but incomplete | Finished or settled |
| **Kids** | Students still in harm / transition | Weight known; not the crisis | No live student pressure on this ask |
| **Meter** | Clean high EUI / load worth inspecting | Corroborate only; accounts unclear | Don’t invent a heat story |

Copy exports a memo-ready brief (Ask · Who · three lenses · sources).

---

## Demo spine (3 minutes)

1. Open **Mel King** (Blend lead) — walk Promise → Kids → Meter on one school.  
2. Open the **student-hours board** / Latin — show why enrollment × severity matters without burying Mel King.  
3. Open **Blackstone** — meter as sensor + $500k placeholder.  
4. Open **$664.65M** — district promise ledger that supports Mel King / Blackstone.  
5. Optional: **Trap** → TechBoston / 9 Peacevale — where bills die without an account map.

Full script: [`DEMO.md`](./DEMO.md).

---

## Do not say this in the room

| Tempting | Reality |
| --- | --- |
| “Capital was cut in half” | Mel King design line collapsed on the map; Core path is live; construction dollars not yet named |
| “The $664.65M *is* the product” | It is one district Promise case. The product is the three-lens brief. |
| “TechBoston’s gas bill proves the boiler” | 12+ accounts on 9 Peacevale; tickets can be simulated; ARP doesn’t fund boilers |
| “Finished schools were cancelled” | Kennedy / Carter / Sarah Roberts completed — Promise Ledger tracks completions |
| “Just rank by student-hours” | Then Mel King loses to Latin every time. Blend lead = promise + kids + calendar, not one number |

---

## Data

Lead cases use PUBLIC event files under `data/schools/`, the adopted FY27 education page, enrollment history, BuildBPS 2015–16, BERDO 2023, and public MSBA / committee records. Simulated work orders stay behind **Trap**.

Regenerate derived metrics:

```bash
python3 scripts/rebuild-signals.py
```

Writes `lib/data/signals.json` (student-hours board, Mel King campuses, TechBoston, Blackstone, unnamed line totals).

---

## Run

```bash
npm install
npm run dev
```

Dev server on port **3847**.

Cases: `lib/cases.ts`. UI: `components/desk.tsx`. Signals: `lib/data/signals.json`.

---

## Closing line

> Rankers sort the record. We check the promise, weight the kids, and read the meter.

Checked against City of Boston FY27 capital documents and this repo’s public files · December 5, 2026.
