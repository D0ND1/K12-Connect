import { getEntity, listEntities } from "@/lib/backend/entities";
import { calendarForEntity } from "@/lib/backend/calendar";
import { fuseBuilding } from "@/lib/backend/fuse";
import { accountMapFromWarehouse, ensureWarehouse } from "@/lib/backend/warehouse";
import { detectSlips } from "@/lib/backend/capital-slip";
import { buildingSignals } from "@/lib/backend/signals";
import { leaveOneOutAttribution } from "@/lib/backend/stats";
import { cite, claim } from "@/lib/backend/evidence";
import {
  audiencesForBuilding,
  type AudienceLayers,
} from "@/lib/backend/multi-explain";

export type BuildingExplanation = {
  buildingId: string;
  name: string;
  neighborhood: string | null;
  headline: string;
  summary: string;
  lenses: {
    promise: { state: string; bullets: string[] };
    kids: { state: string; bullets: string[] };
    meter: { state: string; bullets: string[] };
  };
  fusion: {
    posterior: number;
    method: string;
    attributions: ReturnType<typeof leaveOneOutAttribution>["attributions"];
    topDriver: string | null;
    voi: ReturnType<typeof fuseBuilding> extends infer T
      ? T extends { voi: infer V }
        ? V
        : null
      : null;
  } | null;
  signals: ReturnType<typeof buildingSignals>;
  calendar: ReturnType<typeof calendarForEntity> | null;
  slips: { id: string; kind: string; title: string; deltaPct: number | null }[];
  ask: string;
  who: string;
  window: string;
  claim: ReturnType<typeof claim>;
  /** Multi-audience layers — same truth, different depth (plain / desk / technical). */
  layers: AudienceLayers;
};

/**
 * Decision-grade explanation for one building.
 * Uses leave-one-out attribution on the fused posterior + PUBLIC/DERIVED signal trends.
 */
export function explainBuilding(buildingId: string): BuildingExplanation | null {
  ensureWarehouse();
  const e = getEntity(buildingId);
  if (!e) return null;

  const signals = buildingSignals(buildingId);
  const fused = fuseBuilding(buildingId);
  const meter = accountMapFromWarehouse(buildingId);
  const cal = calendarForEntity(e);
  const slips = detectSlips().filter((s) =>
    s.matchedTitles.some((t) => {
      const blob = `${e.name} ${e.historicalName}`.toLowerCase();
      return tokenizeLoose(t).filter((x) => blob.includes(x)).length >= 2;
    }),
  );

  const channels =
    fused?.channels.map((c) => ({
      id: c.lens,
      signal: c.signal,
      reliability: c.reliability,
    })) ?? [];
  const attribution = channels.length
    ? leaveOneOutAttribution(channels)
    : null;
  const topDriver = attribution?.attributions[0]?.id ?? null;

  const promiseBullets: string[] = [];
  for (const s of slips.slice(0, 4)) {
    promiseBullets.push(
      `${s.kind}: ${s.title}` +
        (s.deltaPct != null ? ` (${s.deltaPct > 0 ? "+" : ""}${s.deltaPct}%)` : ""),
    );
  }
  if (signals?.msba.length) {
    for (const m of signals.msba.slice(0, 3)) {
      promiseBullets.push(
        `MSBA ${m.projectType} · ${m.phase} · ${m.scope} (match ${m.matchScore})`,
      );
    }
  }
  if (!promiseBullets.length) {
    promiseBullets.push("No capital slip or MSBA link matched this campus on current maps.");
  }

  const kidsBullets: string[] = [
    `Student-hours ${e.studentHours.toLocaleString("en-US")} (enrollment ${e.students2026} × severity ${e.severity}).`,
  ];
  if (e.lowIncomePct != null) {
    kidsBullets.push(`Low-income share ${e.lowIncomePct}% (SY2026 derived).`);
  }
  if (signals?.enrollment) {
    kidsBullets.push(signals.enrollment.explanation);
  }
  if (signals?.systemsDeficient.length) {
    kidsBullets.push(
      `BuildBPS deficient/high systems: ${signals.systemsDeficient
        .map((s) => `${s.system}=${s.label}`)
        .slice(0, 5)
        .join("; ")}.`,
    );
  }

  const meterBullets: string[] = [
    `Account map tier=${meter.tier}, confidence=${meter.confidence}, gas=${meter.gasAccounts}, utility=${meter.utilityAccounts}.`,
  ];
  if (meter.warning) meterBullets.push(meter.warning);
  if (signals?.eui) meterBullets.push(signals.eui.explanation);
  if (e.siteEui2023 != null) {
    meterBullets.push(`BERDO 2023 site EUI ${e.siteEui2023} kBtu/sf; ENERGY STAR ${e.energyStar2023 ?? "—"}.`);
  }
  meterBullets.push(
    `Trap (SIMULATED, not promise evidence): FCI=${signals?.trap.fci ?? "—"}, open WOs=${signals?.trap.openWorkOrders ?? "—"}.`,
  );

  const promiseState = slips.some((s) => s.kind === "collapse")
    ? "gap"
    : slips.length || (signals?.msba.length ?? 0)
      ? "check"
      : "holds";
  const kidsState =
    e.severity >= 3 || (signals?.enrollment?.direction === "falling" && (signals.enrollment.pctChange ?? 0) < -20)
      ? "gap"
      : "check";
  const meterState =
    meter.utilityAccounts > 1 || meter.tier === "low" ? "holds" : meter.tier === "medium" ? "check" : "check";

  const headlineParts = [e.name];
  if (promiseState === "gap") headlineParts.push("capital collapse on the map");
  if (kidsState === "gap") headlineParts.push("kids-side pressure");
  if (meterState === "holds") headlineParts.push("meter HOLD");
  const headline = headlineParts.join(" — ");

  const summaryParts: string[] = [];
  summaryParts.push(
    `${e.name} (${e.neighborhood || "Boston"}) carries ${e.studentHours} student-hours across ${e.students2026} enrolled students.`,
  );
  if (attribution && topDriver) {
    const top = attribution.attributions[0];
    summaryParts.push(
      `Fused need posterior is ${(attribution.baseline * 100).toFixed(1)}%. Leave-one-out says the strongest driver is “${topDriver}” (Δ=${top.deltaIfRemoved} if removed).`,
    );
  }
  if (signals?.enrollment?.direction === "falling") {
    summaryParts.push(signals.enrollment.explanation);
  }
  if (slips[0]) {
    summaryParts.push(
      `Capital lens: ${slips[0].kind} on “${slips[0].title}”` +
        (slips[0].deltaPct != null ? ` (${slips[0].deltaPct}%).` : "."),
    );
  }
  if (meter.utilityAccounts > 1) {
    summaryParts.push(
      `Do not lead with EUI until PFD confirms the account→building map (${meter.utilityAccounts} utility accounts matched).`,
    );
  }
  if (cal.events.length) {
    summaryParts.push(
      `Calendar: next pressure is ${cal.events[0].label} (${cal.events[0].days} days, score ${cal.events[0].score}).`,
    );
  }

  let ask =
    "Keep this campus on the district desk with an evidence pack — do not collapse it into a single score.";
  let who = "BPS Capital / Planning + Public Facilities";
  let window = "This budget cycle";
  if (meter.utilityAccounts > 1) {
    ask = `Hold EUI-led targeting for ${e.name} until Public Facilities confirms the meter map.`;
    who = "Public Facilities Department — account maps";
    window = "Before any ARP / heat-pump shortlist";
  } else if (slips.some((s) => s.kind === "collapse")) {
    ask = `Trace where the collapsed capital dollars for ${e.name} went — MSBA Core, unnamed pool, or deferral — and put the answer on the public brief.`;
    who = "BPS Capital Budget + City OBM";
    window = cal.events[0]
      ? `${cal.events[0].label} (~${cal.events[0].days}d)`
      : "Before FY28 mark-up";
  } else if (signals?.enrollment && (signals.enrollment.pctChange ?? 0) < -25) {
    ask = `Explain enrollment collapse alongside facility condition so right-sizing does not erase ${e.name}'s remaining student-hours.`;
    who = "BPS Enrollment Planning + Facilities";
    window = "Before seat proposals";
  }

  const explClaim = claim(
    "explain.building",
    {
      posterior: attribution?.baseline ?? null,
      topDriver,
      promiseState,
      kidsState,
      meterState,
    },
    [
      cite({
        sourceClass: "computed",
        rule: "leave-one-out attribution on reliability-weighted fusion; trends via Theil–Sen on PUBLIC series",
        excerpt: summaryParts.join(" "),
        key: buildingId,
      }),
    ],
    {
      confidence: fused?.claim.confidence ?? 0.6,
      state: promiseState === "gap" || kidsState === "gap" ? "gap" : "check",
      note: "Explanation is triage narrative — not a funding rank.",
    },
  );

  const layers = audiencesForBuilding({
    buildingId: e.id,
    name: e.name,
    neighborhood: e.neighborhood,
    headline,
    summary: summaryParts.join(" "),
    ask,
    who,
    window,
    studentHours: e.studentHours,
    students2026: e.students2026,
    promiseState,
    kidsState,
    meterState,
    promiseBullets,
    kidsBullets,
    meterBullets,
    posterior: attribution?.baseline ?? fused?.posterior ?? null,
    topDriver,
    method:
      fused?.method ||
      "leave-one-out attribution on reliability-weighted fusion; Theil–Sen on PUBLIC series",
    attributions: (attribution?.attributions ?? []).map((a) => ({
      id: a.id,
      deltaIfRemoved: a.deltaIfRemoved,
    })),
    voi: fused?.voi ?? null,
    utilityAccounts: meter.utilityAccounts,
    meterTier: meter.tier,
    enrollmentDirection: signals?.enrollment?.direction ?? null,
    enrollmentPctChange: signals?.enrollment?.pctChange ?? null,
    slipKinds: slips.map((s) => s.kind),
    claimId: explClaim.claimId,
    hasTrap: Boolean(signals?.trap),
  });

  return {
    buildingId: e.id,
    name: e.name,
    neighborhood: e.neighborhood,
    headline,
    summary: summaryParts.join(" "),
    lenses: {
      promise: { state: promiseState, bullets: promiseBullets },
      kids: { state: kidsState, bullets: kidsBullets },
      meter: { state: meterState, bullets: meterBullets },
    },
    fusion: fused
      ? {
          posterior: fused.posterior,
          method: fused.method,
          attributions: attribution?.attributions ?? [],
          topDriver,
          voi: fused.voi,
        }
      : null,
    signals,
    calendar: cal,
    slips: slips.map((s) => ({
      id: s.id,
      kind: s.kind,
      title: s.title,
      deltaPct: s.deltaPct ?? null,
    })),
    ask,
    who,
    window,
    claim: explClaim,
    layers,
  };
}

function tokenizeLoose(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

export function districtSignalBoard(limit = 25) {
  ensureWarehouse();
  const rows = listEntities()
    .filter((e) => e.students2026 > 0)
    .map((e) => {
      const enr = buildingSignals(e.id);
      const meter = accountMapFromWarehouse(e.id);
      const enrollmentDirection = enr?.enrollment?.direction ?? "unknown";
      const enrollmentPctChange = enr?.enrollment?.pctChange ?? null;
      const deficientSystems = enr?.systemsDeficient.length ?? 0;
      const msbaLinks = enr?.msba.length ?? 0;
      const plainBits: string[] = [
        `${e.name}: ${e.studentHours.toLocaleString("en-US")} student-hours`,
      ];
      if (enrollmentDirection === "falling" && enrollmentPctChange != null) {
        plainBits.push(`enrollment ${enrollmentPctChange}%`);
      }
      if (deficientSystems) plainBits.push(`${deficientSystems} deficient systems`);
      if (meter.utilityAccounts > 1) plainBits.push("meter HOLD");
      if (msbaLinks) plainBits.push(`${msbaLinks} MSBA link(s)`);
      return {
        id: e.id,
        name: e.name,
        neighborhood: e.neighborhood,
        students: e.students2026,
        studentHours: e.studentHours,
        enrollmentDirection,
        enrollmentPctChange,
        euiDirection: enr?.eui?.direction ?? "unknown",
        euiPctChange: enr?.eui?.pctChange ?? null,
        deficientSystems,
        msbaLinks,
        meterTier: meter.tier,
        utilityAccounts: meter.utilityAccounts,
        plain: plainBits.join(" · "),
        desk: `explain?buildingId=${e.id}`,
      };
    })
    .sort((a, b) => {
      const aPressure =
        (a.enrollmentPctChange != null && a.enrollmentPctChange < -20 ? 2 : 0) +
        a.deficientSystems +
        (a.utilityAccounts > 1 ? 1 : 0) +
        a.msbaLinks;
      const bPressure =
        (b.enrollmentPctChange != null && b.enrollmentPctChange < -20 ? 2 : 0) +
        b.deficientSystems +
        (b.utilityAccounts > 1 ? 1 : 0) +
        b.msbaLinks;
      return bPressure - aPressure || b.studentHours - a.studentHours;
    })
    .slice(0, limit);

  return {
    method:
      "District signal board from PUBLIC enrollment Theil–Sen, BERDO EUI trends, BuildBPS systems, MSBA links, warehouse account maps.",
    explainability:
      "Each row includes plain (anyone) and desk (link to full multi-audience explain). Same underlying signals.",
    count: rows.length,
    rows,
  };
}
