import { getDb, num } from "@/lib/db";
import { getBuilding, listBuildings, medianEui, type BuildingRow } from "@/lib/engine/buildings";
import type { LensState } from "@/lib/engine/severity";

export type AccountCluster = {
  addressQuery: string;
  gasAccounts: number;
  utilityAccounts: number;
  siteNames: string[];
  gas2021ThermsApprox: number | null;
  confidence: "high" | "low";
  warning: string | null;
  source: "public";
};

export type MeterReading = {
  buildingId: string;
  building: BuildingRow | null;
  siteEui2023: number | null;
  medianSchoolEui: number;
  euiRatio: number | null;
  energyStar2023: number | null;
  state: LensState;
  accounts: AccountCluster | null;
  note: string;
  arpRule: string;
};

function streetKey(address: string): string {
  const m = address.match(/\d+\s+([A-Za-z]+)/);
  return (m?.[1] || address.split(/\s+/)[1] || address).toLowerCase();
}

export function accountCluster(addressFragment: string): AccountCluster {
  const db = getDb();
  const like = `%${addressFragment}%`;
  const rows = db
    .prepare(
      `SELECT AccountNumber as acct, SiteName as site, EnergyTypeName as typ,
              InvoiceDate as dt, TotalConsumption as cons
       FROM public_energy_monthly_bps
       WHERE StreetAddress LIKE ?`,
    )
    .all(like) as Record<string, unknown>[];

  const gasAccts = new Set<string>();
  const allAccts = new Set<string>();
  const sites = new Set<string>();
  let gas2021 = 0;

  for (const r of rows) {
    const acct = String(r.acct || "");
    const typ = String(r.typ || "").toLowerCase();
    const site = String(r.site || "").trim();
    const dt = String(r.dt || "");
    if (acct) allAccts.add(acct);
    if (site) sites.add(site);
    if (typ.includes("gas") && acct) {
      gasAccts.add(acct);
      if (/\b2021\b/.test(dt)) gas2021 += num(r.cons);
    }
  }

  const multi = gasAccts.size > 1 || sites.size > 1;
  return {
    addressQuery: addressFragment,
    gasAccounts: gasAccts.size,
    utilityAccounts: allAccts.size,
    siteNames: [...sites].sort(),
    gas2021ThermsApprox: gas2021 > 0 ? Math.round(gas2021) : null,
    confidence: multi ? "low" : gasAccts.size === 1 ? "high" : "low",
    warning: multi
      ? "Multiple utility accounts / site names share this address. Do not attribute a spike to one boiler without an account map."
      : null,
    source: "public",
  };
}

export function meterForBuilding(id: string): MeterReading {
  const building = getBuilding(id);
  const median = medianEui();
  const eui = building?.siteEui2023 ?? null;
  const ratio = eui && median ? Math.round((eui / median) * 10) / 10 : null;

  let fragment = "";
  if (building?.address) {
    if (/peacevale/i.test(building.address)) fragment = "Peacevale";
    else if (/shawmut/i.test(building.address)) fragment = "Shawmut";
    else if (/pasteur/i.test(building.address)) fragment = "Pasteur";
    else fragment = streetKey(building.address);
  }

  const accounts = fragment ? accountCluster(fragment) : null;

  let state: LensState = "check";
  let note =
    "Meter is a corroborating lens. High EUI or gas load can trigger inspection — not a funding award by itself.";

  if (accounts && accounts.confidence === "low") {
    state = "holds";
    note =
      accounts.warning ||
      "Account map is ambiguous. Hold the meter claim until Public Facilities confirms which accounts belong to this building.";
  } else if (ratio != null && ratio >= 1.5 && accounts?.confidence === "high") {
    state = "gap";
    note = `Site EUI ${eui} is ~${ratio}× the school median (${median}). Clean enough account map to ask for inspection.`;
  } else if (ratio != null && ratio >= 1.5) {
    state = "check";
    note = `Elevated EUI (${eui} vs median ${median}) — confirm accounts before treating as a heat finding.`;
  }

  return {
    buildingId: id,
    building,
    siteEui2023: eui,
    medianSchoolEui: median,
    euiRatio: ratio,
    energyStar2023: building?.energyStar2023 ?? null,
    state,
    accounts,
    note,
    arpRule:
      "ARP today co-funds roofs, windows/doors, and heat pumps — not a boiler swap sold off a gas chart.",
  };
}

export function highEuiBoard(limit = 15) {
  const median = medianEui();
  return listBuildings()
    .filter((b) => b.siteEui2023 != null && b.siteEui2023 >= median * 1.4)
    .sort((a, b) => (b.siteEui2023 ?? 0) - (a.siteEui2023 ?? 0))
    .slice(0, limit)
    .map((b) => ({
      id: b.id,
      name: b.name,
      students2026: b.students2026,
      siteEui2023: b.siteEui2023,
      energyStar2023: b.energyStar2023,
      euiRatio: b.siteEui2023
        ? Math.round((b.siteEui2023 / median) * 10) / 10
        : null,
      medianSchoolEui: median,
      address: b.address,
      source: b.source,
    }));
}
