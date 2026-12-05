# K12-Connect — NAMED

Schools-track desk for the Grok Bot Hackathon.

**What it does:** one card per live decision. A card leaves this desk only when four locks agree, and only addressed to the person who can still sign.

1. **Ledger** — need / promise / money (including the $664.65M line with no school name)
2. **Kids** — students still enrolled, not a condition score
3. **Meter** — utility rule only; full invoice scan is later
4. **Desk** — mayor, Skipper, School Committee, Council, capital planning, PFD, or MSBA

**What it does not do:** rank buildings, write grant prose, invent cuts, or treat simulated work orders as city facts.

## Run

```bash
npm install
npm run dev
```

Dev server: port **3847**. Dataset stays under `data/schools/` (already in this repo).

## Open with this

The adopted FY27–31 plan has **$664,650,000** on “Implementation of Long-Term Facilities Plan at Several Schools.” All of it is FY28–31. No building is named. The event project map drops that row. Deduped map ≈ $579M. Add the missing line ≈ $1.24B — that matches the city’s “over $1.2B / ~30% of capital.”

Then sort **By named dollars**. The unnamed line falls. That is the ranking every other team will ship.

Then open **Mel King**: 80 students, 91% low income, December MSBA answer, construction 2031 if invited, $500k design placeholder on the map.

## Do not claim

| Tempting line | Reality |
| --- | --- |
| “$225M for the facilities plan disappeared” | It grew into the $664.65M line |
| “School capital was cut in half” | BPS is ~$1.2B / ~28–30% of the city plan |
| “Ruth Batson / Shaw-Taylor were cut” | Design lines are real; construction dollars sit inside the unnamed reserve until published |
| “P.J. Kennedy was cancelled” | Finished. Same for Carter and Sarah Roberts |
| “TechBoston’s gas bill proves the boiler failed” | Multi-account address. Simulated tickets only. ARP no longer funds boilers |
| “$0 spent means stalled” | Adams has a $20.2M appropriation (12–0). Ask PFD about invoices |

## Demo (~3 minutes)

1. Unnamed $664.65M card  
2. Sort by named dollars  
3. Mel King  
4. Closed correctly → Kennedy / Carter / Sarah Roberts (false-alarm trap)  
5. Sign one card (name + reason required)

Simulated filter stays off until the last 15 seconds, if at all.

## Repo layout

| Path | Role |
| --- | --- |
| `app/`, `components/`, `lib/` | The desk |
| `lib/cases.ts` | Every card, source, and ask — edit here |
| `data/schools/` | Event dataset (public + simulated) |
| `DEMO.md` | Script and judge answers |

Checked against the City of Boston FY27 capital docs and this repo’s public files on December 5, 2026.
