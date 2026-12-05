/**
 * Multi-audience explanations (ATRS / ICO-style layering).
 * Same underlying claim and numbers — different depth of presentation.
 * Layers: plain (anyone) → desk (staff) → technical (auditor / engineer).
 */

export type ExplainAudience = "plain" | "desk" | "technical";

export type AudienceLayers = {
  /** Shared identity — every layer resolves to the same truth. */
  principle: "layer_presentation_not_truth";
  claimId: string | null;
  audiences: {
    plain: {
      headline: string;
      inShort: string;
      whyItMatters: string[];
      whatItIsNot: string;
      nextStep: string;
    };
    desk: {
      ask: string;
      who: string;
      window: string;
      drivers: string[];
      holds: string[];
      evidenceHints: string[];
    };
    technical: {
      method: string;
      metrics: Record<string, string | number | null>;
      sourceClasses: string[];
      limits: string[];
      reconstruct: string;
    };
  };
  /** What could flip the conclusion (counterfactual / VoI). */
  whatWouldChange: string[];
  /** Material gaps still visible — never papered over. */
  missing: string[];
};

export type GlossaryEntry = {
  term: string;
  plain: string;
  desk: string;
  technical: string;
};

const GLOSSARY: GlossaryEntry[] = [
  {
    term: "student-hours",
    plain: "How many kids are in a building that also needs serious facility work.",
    desk: "enrollment × max severity of air/boilers/ventilation — a pressure signal, not a funding formula.",
    technical:
      "students2026 × max(severity of air, boilers, ventilation) from BuildBPS + DESE enrollment; severity map Replace/Deficient=4 … Good=1.",
  },
  {
    term: "capital slip",
    plain: "A school project that shrank, vanished, or got renamed between capital plan years.",
    desk: "FY-to-FY title match with collapse / vanish / rename kinds — confirm before calling a cut.",
    technical:
      "Jaccard token match across PUBLIC capital plan FY25–FY27 education lines; deltaPct on matched budget; evidence cites public_capital_plan_* tables.",
  },
  {
    term: "meter HOLD",
    plain: "We matched more than one utility account to this school, so energy numbers are not ready to drive a decision.",
    desk: "Multi-account / shared-meter map — PFD must confirm before EUI-led targeting.",
    technical:
      "k12_account_maps.utility_accounts > 1 → tier low; never auto-merge; Trap/SIMULATED CMMS cannot override.",
  },
  {
    term: "fused need",
    plain: "A combined “how urgent is this campus?” signal that listens more to trustworthy data than shaky data.",
    desk: "Reliability-weighted blend of kids / equity / promise / calendar / meter — triage only, not a rank.",
    technical:
      "posterior = Σ signal_i × reliability_i / Σ reliability_i; leave-one-out attribution; meter reliability = account-map confidence.",
  },
  {
    term: "Pareto frontier",
    plain: "Schools that are not clearly beaten by another school on every important measure at once.",
    desk: "Anti-ranker: undominated on hours × equity × calendar urgency — Mel King can lead without monopolizing.",
    technical:
      "Non-dominated set on normalized axes {hours, equity, calendar}; working set includes forced IDs when explaining one campus.",
  },
  {
    term: "SIMULATED / Trap",
    plain: "Fake stand-in facility data used only to show what owner-only systems might look like — never real promise proof.",
    desk: "Trap overlay (FCI, work orders) labeled SIMULATED; excluded from PUBLIC promise evidence.",
    technical:
      "sourceClass=simulated tables; coerceSourceClass blocks simulated→public laundering; explain Trap separately.",
  },
  {
    term: "claimId",
    plain: "A short ID you can paste to pull the exact evidence behind a statement.",
    desk: "GET /api/evidence?claimId= resolves slips, maps, trends, briefs.",
    technical:
      "sha1 prefix indexed in k12_claims; prefix lookup ≥8 chars; briefs may be computed outside warehouse.",
  },
  {
    term: "Theil–Sen",
    plain: "A sturdy way to see if enrollment or energy use is trending up or down over years.",
    desk: "Median pairwise slope on PUBLIC yearly series — resists outliers.",
    technical:
      "stats.theilSen on (year, value) points; direction from slope sign; pctChange vs first/last observed.",
  },
];

export function glossary(term?: string | null): {
  method: string;
  count: number;
  entries: GlossaryEntry[];
} {
  const q = (term || "").trim().toLowerCase();
  const entries = q
    ? GLOSSARY.filter(
        (e) =>
          e.term.toLowerCase().includes(q) ||
          e.plain.toLowerCase().includes(q) ||
          e.desk.toLowerCase().includes(q),
      )
    : GLOSSARY;
  return {
    method:
      "Multi-audience glossary — plain / desk / technical say the same thing at different depth (ATRS-style layering).",
    count: entries.length,
    entries,
  };
}

type BuildingExplainInput = {
  buildingId: string;
  name: string;
  neighborhood: string | null;
  headline: string;
  summary: string;
  ask: string;
  who: string;
  window: string;
  studentHours: number;
  students2026: number;
  promiseState: string;
  kidsState: string;
  meterState: string;
  promiseBullets: string[];
  kidsBullets: string[];
  meterBullets: string[];
  posterior: number | null;
  topDriver: string | null;
  method: string;
  attributions: { id: string; deltaIfRemoved: number }[];
  voi: { worthResolvingAccountMap: boolean; note: string; delta: number } | null;
  utilityAccounts: number;
  meterTier: string;
  enrollmentDirection: string | null;
  enrollmentPctChange: number | null;
  slipKinds: string[];
  claimId: string | null;
  hasTrap: boolean;
};

function driverPlain(id: string | null): string {
  switch (id) {
    case "kids":
      return "how many students sit in a building that needs work";
    case "equity":
      return "how many of those students come from lower-income households";
    case "promise":
      return "whether capital promises shrank or went missing on the maps";
    case "calendar":
      return "how soon a decision window (budget / MSBA / seats) hits";
    case "meter":
      return "energy intensity — only when the utility accounts look trustworthy";
    default:
      return "several signals together";
  }
}

/** Build layered audiences from an already-computed building explanation. */
export function audiencesForBuilding(input: BuildingExplainInput): AudienceLayers {
  const why: string[] = [];
  why.push(
    `${input.name} serves about ${input.students2026.toLocaleString("en-US")} students (${input.studentHours.toLocaleString("en-US")} student-hours of facility pressure).`,
  );
  if (input.slipKinds.includes("collapse")) {
    why.push("A capital project tied to this campus shrank sharply between plan years.");
  }
  if (input.enrollmentDirection === "falling" && (input.enrollmentPctChange ?? 0) < -15) {
    why.push(
      `Enrollment has been falling (${input.enrollmentPctChange}% on the public series) while the building still carries kids.`,
    );
  }
  if (input.utilityAccounts > 1) {
    why.push(
      "More than one utility account matches this address, so energy charts should not lead the conversation yet.",
    );
  }
  if (input.topDriver) {
    why.push(`Right now the strongest pull on fused need is ${driverPlain(input.topDriver)}.`);
  }

  const holds: string[] = [];
  if (input.utilityAccounts > 1) holds.push("EUI-led targeting on HOLD until PFD confirms the meter map");
  if (input.hasTrap) holds.push("Trap/SIMULATED facility scores are overlays only — not promise evidence");

  const missing: string[] = [];
  if (input.utilityAccounts > 1) missing.push("Authoritative account→building map from Public Facilities");
  if (!input.slipKinds.length) missing.push("Named capital-line match for this campus (may be unnamed-pool only)");
  if (input.enrollmentDirection == null || input.enrollmentDirection === "unknown") {
    missing.push("Enrollment trend series for this org");
  }

  const whatWouldChange: string[] = [];
  if (input.voi?.worthResolvingAccountMap) {
    whatWouldChange.push(
      `Confirming the meter map could move fused need by ~${Math.abs(input.voi.delta).toFixed(2)} — worth resolving first.`,
    );
  }
  if (input.attributions[0]) {
    whatWouldChange.push(
      `If the “${input.attributions[0].id}” channel were removed, posterior shifts by ${input.attributions[0].deltaIfRemoved}.`,
    );
  }
  whatWouldChange.push("A named FY line restored on the capital map would change the promise lens.");

  const drivers = [
    ...input.promiseBullets.slice(0, 2),
    ...input.kidsBullets.slice(0, 2),
    ...input.meterBullets.slice(0, 2),
  ];

  return {
    principle: "layer_presentation_not_truth",
    claimId: input.claimId,
    audiences: {
      plain: {
        headline: input.headline.replace(/\s*—\s*/g, ". "),
        inShort: why[0] || input.summary.slice(0, 180),
        whyItMatters: why.slice(0, 4),
        whatItIsNot:
          "This is not a ranking of which school deserves money. It is a briefing so people can see the evidence.",
        nextStep: input.ask,
      },
      desk: {
        ask: input.ask,
        who: input.who,
        window: input.window,
        drivers,
        holds,
        evidenceHints: [
          input.claimId ? `GET /api/evidence?claimId=${input.claimId}` : "Building claim not indexed",
          `GET /api/explain?buildingId=${input.buildingId}`,
          `GET /api/fuse?buildingId=${input.buildingId}`,
          "GET /api/glossary",
        ],
      },
      technical: {
        method: input.method,
        metrics: {
          posterior: input.posterior,
          topDriver: input.topDriver,
          studentHours: input.studentHours,
          students2026: input.students2026,
          utilityAccounts: input.utilityAccounts,
          meterTier: input.meterTier,
          promiseState: input.promiseState,
          kidsState: input.kidsState,
          meterState: input.meterState,
          enrollmentPctChange: input.enrollmentPctChange,
        },
        sourceClasses: [
          "public (enrollment, capital plans, BERDO energy)",
          "derived (MSBA links, buildings)",
          "computed (fusion, Theil–Sen, leave-one-out)",
          "simulated (Trap overlay only)",
        ],
        limits: [
          "Fused need is triage — not a funding rank or optimization optimum.",
          "Empty address matches are gaps (tier medium), not HOLDs.",
          "SIMULATED Trap never upgrades to PUBLIC promise evidence.",
          "Leave-one-out attributions are channel ablations, not causal proof.",
        ],
        reconstruct: `explain.building claim ${input.claimId || "(none)"} · building ${input.buildingId} · schema v4 warehouse`,
      },
    },
    whatWouldChange,
    missing,
  };
}

export function audiencesForFuse(input: {
  buildingId: string;
  name: string;
  posterior: number;
  method: string;
  channels: { lens: string; signal: number; reliability: number; sourceClass: string }[];
  voi: { worthResolvingAccountMap: boolean; note: string; delta: number };
  claimId: string | null;
  meterTier: string;
}): AudienceLayers {
  const top = [...input.channels].sort(
    (a, b) => b.signal * b.reliability - a.signal * a.reliability,
  )[0];
  const why = [
    `${input.name}'s combined need score is about ${Math.round(input.posterior * 100)} out of 100 for triage briefing.`,
    top
      ? `The loudest trustworthy pull right now is the ${top.lens} lens.`
      : "Channels are balanced — no single lens dominates.",
    input.voi.worthResolvingAccountMap
      ? "Fixing the utility account map could change this score enough to matter."
      : "Clarifying the meter map would not move this score much.",
  ];
  return {
    principle: "layer_presentation_not_truth",
    claimId: input.claimId,
    audiences: {
      plain: {
        headline: `${input.name}: fused need ${Math.round(input.posterior * 100)}%`,
        inShort: why[0],
        whyItMatters: why,
        whatItIsNot: "Not a league table. Not a budget award. A briefing weight for the desk.",
        nextStep: input.voi.worthResolvingAccountMap
          ? "Ask Public Facilities to confirm the account map before chasing EUI."
          : "Read the building explain pack and keep the campus on the multi-lane desk.",
      },
      desk: {
        ask: "Use fused need to prioritize briefing depth — not to cut a school from the queue.",
        who: "District desk / capital triage",
        window: "This cycle",
        drivers: input.channels.map(
          (c) =>
            `${c.lens}: signal=${c.signal.toFixed(2)} × reliability=${c.reliability.toFixed(2)} (${c.sourceClass})`,
        ),
        holds: input.meterTier === "low" ? ["Meter channel muted by low map confidence"] : [],
        evidenceHints: [
          input.claimId ? `GET /api/evidence?claimId=${input.claimId}` : "fuse claim",
          `GET /api/explain?buildingId=${input.buildingId}`,
        ],
      },
      technical: {
        method: input.method,
        metrics: {
          posterior: input.posterior,
          channelCount: input.channels.length,
          voiDelta: input.voi.delta,
          meterTier: input.meterTier,
        },
        sourceClasses: [...new Set(input.channels.map((c) => c.sourceClass))],
        limits: [
          "Low-reliability meter cannot dominate posterior.",
          "VoI compares posterior if meter reliability were 0.85.",
        ],
        reconstruct: `fuse.need ${input.claimId || ""} · ${input.buildingId}`,
      },
    },
    whatWouldChange: [
      input.voi.note,
      top ? `Ablating ${top.lens} would most change the blend.` : "No dominant channel.",
    ],
    missing:
      input.meterTier === "low" || input.meterTier === "medium"
        ? ["Higher-confidence account map"]
        : [],
  };
}

export function audiencesForClaim(input: {
  claimId: string;
  kind: string;
  buildingId: string | null;
  refKind: string;
  payload: unknown;
}): AudienceLayers {
  const payloadStr = JSON.stringify(input.payload ?? {}).slice(0, 240);
  const plainKind = input.kind.replace(/\./g, " ");
  return {
    principle: "layer_presentation_not_truth",
    claimId: input.claimId,
    audiences: {
      plain: {
        headline: `Evidence chip: ${plainKind}`,
        inShort: `This ID points at a saved piece of evidence (${plainKind}) you can show in a meeting.`,
        whyItMatters: [
          "Anyone can re-open the same fact later with the same ID.",
          input.buildingId
            ? `It is tied to building ${input.buildingId}.`
            : "It is a district-level or project-level claim.",
        ],
        whatItIsNot: "The claim ID is not a score and not a ranking.",
        nextStep: "Open the building explain pack or the capital slip board for full context.",
      },
      desk: {
        ask: "Cite this claimId on the brief so reviewers can audit the statement.",
        who: "Anyone writing a desk brief",
        window: "Whenever the claim is used in public narrative",
        drivers: [`kind=${input.kind}`, `refKind=${input.refKind}`],
        holds: [],
        evidenceHints: [`GET /api/evidence?claimId=${input.claimId}`],
      },
      technical: {
        method: "k12_claims index + optional brief compute path",
        metrics: {
          kind: input.kind,
          refKind: input.refKind,
          buildingId: input.buildingId,
        },
        sourceClasses: ["computed", "public", "derived"],
        limits: ["Payload may be truncated in plain views; full JSON on this endpoint."],
        reconstruct: payloadStr,
      },
    },
    whatWouldChange: ["Rebuilding the warehouse rematerializes claim payloads from source tables."],
    missing: [],
  };
}

/** Pick one audience layer (plain | desk | technical). */
export function selectAudience(
  pack: AudienceLayers,
  audience: string | null | undefined,
): AudienceLayers["audiences"][ExplainAudience] {
  const a = (audience || "").toLowerCase();
  if (a === "desk") return pack.audiences.desk;
  if (a === "technical") return pack.audiences.technical;
  return pack.audiences.plain;
}
