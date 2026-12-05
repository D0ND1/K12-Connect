import { getSource, num } from "@/lib/backend/db";
import { getEntity, listEntities, type BuildingEntity } from "@/lib/backend/entities";
import { tokenize } from "@/lib/backend/normalize";
import { cite, claim, type Claim } from "@/lib/backend/evidence";

export type AccountRow = {
  accountNumber: string;
  siteName: string;
  energyType: string;
  consumption: number;
  year: string | null;
};

export type AccountMapResult = {
  buildingId: string | null;
  addressQuery: string;
  gasAccounts: number;
  utilityAccounts: number;
  siteNames: string[];
  topGasShare: number | null;
  gas2021ThermsApprox: number | null;
  confidence: number;
  tier: "high" | "medium" | "low";
  autoMergeAllowed: false;
  warning: string | null;
  claim: Claim;
  accounts: { accountNumber: string; siteName: string; energyType: string; share: number }[];
};

/**
 * DOE energy-data guidance: match meters to assets; flag multi-meter / shared-meter.
 * MDM guidance: probabilistic match ranks review queue — never auto-merges.
 */
export function mapAccountsForBuilding(buildingId: string): AccountMapResult {
  const entity = getEntity(buildingId);
  const fragment =
    entity?.street.fragment ||
    (entity?.address ? tokenize(entity.address)[0] : "") ||
    buildingId;
  return mapAccounts(fragment, entity);
}

export function mapAccounts(
  addressFragment: string,
  entity: BuildingEntity | null = null,
): AccountMapResult {
  const db = getSource();
  const like = `%${addressFragment}%`;
  const rows = db
    .prepare(
      `SELECT AccountNumber as acct, SiteName as site, EnergyTypeName as typ,
              InvoiceDate as dt, TotalConsumption as cons
       FROM public_energy_monthly_bps
       WHERE StreetAddress LIKE ?`,
    )
    .all(like) as Record<string, unknown>[];

  const gas = new Map<string, { site: string; cons: number }>();
  const all = new Set<string>();
  const sites = new Set<string>();
  let gas2021 = 0;
  let gasTotal = 0;

  for (const r of rows) {
    const acct = String(r.acct || "");
    const typ = String(r.typ || "").toLowerCase();
    const site = String(r.site || "").trim();
    const dt = String(r.dt || "");
    const cons = num(r.cons);
    if (acct) all.add(acct);
    if (site) sites.add(site);
    if (typ.includes("gas") && acct) {
      const cur = gas.get(acct) || { site, cons: 0 };
      cur.cons += cons;
      if (site) cur.site = site;
      gas.set(acct, cur);
      gasTotal += cons;
      if (/\b2021\b/.test(dt)) gas2021 += cons;
    }
  }

  const gasAccounts = gas.size;
  const siteNames = [...sites].sort();
  let topGasShare: number | null = null;
  const accountShares = [...gas.entries()]
    .map(([accountNumber, v]) => {
      const share = gasTotal > 0 ? v.cons / gasTotal : 0;
      return {
        accountNumber,
        siteName: v.site,
        energyType: "Natural Gas",
        share: Math.round(share * 1000) / 10,
      };
    })
    .sort((a, b) => b.share - a.share);
  if (accountShares[0]) topGasShare = accountShares[0].share / 100;

  // Name overlap between entity and site names
  const nameTokens = new Set(
    entity ? tokenize(`${entity.name} ${entity.historicalName}`) : [],
  );
  let siteNameHits = 0;
  for (const s of siteNames) {
    for (const t of tokenize(s)) if (nameTokens.has(t)) siteNameHits += 1;
  }

  let confidence = 0.2;
  let tier: AccountMapResult["tier"] = "low";
  let warning: string | null = null;

  if (gasAccounts === 0 && all.size === 0) {
    confidence = 0.1;
    warning = "No utility rows matched this address fragment.";
  } else if (gasAccounts > 1 || siteNames.length > 1) {
    confidence = 0.2;
    tier = "low";
    warning =
      "Multiple utility accounts / site names share this address. Do not attribute a spike to one boiler — queue for Public Facilities account map (never auto-merge).";
    // Concentration can raise confidence slightly for triage, not for auto-merge
    if (topGasShare != null && topGasShare >= 0.8) {
      confidence = 0.35;
      warning += ` One account holds ~${Math.round(topGasShare * 100)}% of matched gas — still not auto-merged.`;
    }
  } else if (gasAccounts === 1 && siteNames.length <= 1) {
    if (siteNameHits > 0) {
      confidence = 0.85;
      tier = "high";
    } else {
      confidence = 0.65;
      tier = "medium";
      warning =
        "Single gas account, but site name does not overlap school tokens — confirm before using as meter evidence.";
    }
  } else {
    confidence = 0.4;
    tier = "medium";
  }

  const state = tier === "low" ? "holds" : tier === "medium" ? "check" : "check";

  const claimObj = claim(
    "meter.account_map",
    {
      gasAccounts,
      utilityAccounts: all.size,
      siteNames,
      topGasShare,
      confidence,
      tier,
    },
    [
      cite({
        sourceClass: "public",
        table: "public_energy_monthly_bps",
        key: addressFragment,
        field: "AccountNumber",
        excerpt: `${gasAccounts} gas / ${all.size} utility accounts; sites=${siteNames.join("|") || "—"}`,
        rule: "confidence: multi-account→low; single+name-overlap→high; never auto-merge",
      }),
    ],
    {
      confidence,
      state,
      note: warning || undefined,
    },
  );

  return {
    buildingId: entity?.id ?? null,
    addressQuery: addressFragment,
    gasAccounts,
    utilityAccounts: all.size,
    siteNames,
    topGasShare,
    gas2021ThermsApprox: gas2021 > 0 ? Math.round(gas2021) : null,
    confidence,
    tier,
    autoMergeAllowed: false,
    warning,
    claim: claimObj,
    accounts: accountShares.slice(0, 12),
  };
}

export function multiAccountBoard(limit = 20) {
  // Derive from known building streets — expensive if naive; sample entities with street fragments
  const entities = listEntities().filter((e) => e.street.fragment);
  const scored = entities.map((e) => {
    const m = mapAccountsForBuilding(e.id);
    return {
      id: e.id,
      name: e.name,
      address: e.address,
      gasAccounts: m.gasAccounts,
      utilityAccounts: m.utilityAccounts,
      siteNames: m.siteNames,
      confidence: m.confidence,
      tier: m.tier,
      warning: m.warning,
    };
  });
  return scored
    .filter((s) => s.utilityAccounts > 1)
    .sort((a, b) => b.utilityAccounts - a.utilityAccounts)
    .slice(0, limit);
}
