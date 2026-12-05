# K12-Connect

Building health and the capital desk for Boston Public Schools, from one set of records.

**[Open the live site](https://d0nd1.github.io/K12-Connect/)** · **[Watch the trailer](https://d0nd1.github.io/K12-Connect/trailer/k12-connect-trailer.mp4)**

## The two views

**School health.** [d0nd1.github.io/K12-Connect](https://d0nd1.github.io/K12-Connect/)

The 111 schools with students on this year’s roster are on one map. A mark uses the same 1–5 score as the card beneath it: air, student-hours, plant and ventilation, and students affected. Choose a school, or select a mark, for enrollment, the score, and the repairs already in the capital plan.

**Capital desk.** [d0nd1.github.io/K12-Connect/desk](https://d0nd1.github.io/K12-Connect/desk/)

The district queue. It carries the unnamed facilities line of $664.65 million, collapse and growth signals in the capital plan, neighborhood pressure, and meter holds. Each brief states the ask, who can answer, and the window.

## Records

The record covers 141 buildings, each under a stable BPS identifier. A school name is an alias.

Capital titles are matched across fiscal years 2024–2027. An uncertain match is left marked as uncertain.

Energy is shown once the account map is confident. A site with several accounts stays on hold.

The shortlist is the frontier of student-hours, equity, and calendar pressure. Alongside it, the desk shows what a sort on any single measure would fund.

School scores use public and derived records. Anything simulated is labeled Trap and kept apart from the score.

The public site is a published snapshot of these ledgers.

## Local use

Node.js 22.

```bash
npm install
npm run dev
```

The application is at [http://127.0.0.1:3847](http://127.0.0.1:3847). `npm run verify` checks the database, the warehouse, and the API. `npm run build:pages` writes the static site to `site/`.

Method and deployment: [docs/db/DECISIONS.md](docs/db/DECISIONS.md) · [DEPLOY.md](DEPLOY.md)
