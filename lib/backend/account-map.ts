import { getSource, getWarehouse, num } from "@/lib/backend/db";
import { getEntity, listEntities, type BuildingEntity } from "@/lib/backend/entities";
import { tokenize } from "@/lib/backend/normalize";
import { citePublic, claim, type Claim } from "@/lib/backend/evidence";

export type EnergyAccountRow = {
  accountNumber: string;
  siteName: string;
  energyType: string;
  streetAddress: string;
  consumption: number;
  gas2021: number;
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

export type MultiAccountBoardRow = {
  id: string;
  name: string;
  address: string;
  gasAccounts: number;
  utilityAccounts: number;
  siteNames: string[];
  confidence: number;
  tier: "high" | "medium" | "low";
  warning: string | null;
};

/**
 * One-pass aggregate of BPS energy ledger (~150k monthly → ~1–2k account×street rows).
 * Used to materialize every building's account map without N table scans.
 */
export function loadEnergyAccountAggregate(): EnergyAccountRow[] {
  const db = getSource();
  // Collapse to account×type×street (site name may vary across invoices).
  const rows = db
    .prepare(
      `SELECT AccountNumber as acct,
              MAX(SiteName) as site,
              EnergyTypeName as typ,
              StreetAddress as street,
              SUM(CAST(TotalConsumption AS REAL)) as cons,
              SUM(
                CASE
                  WHEN InvoiceDate LIKE '%2021%'
                   AND lower(COALESCE(EnergyTypeName,'')) LIKE '%gas%'
                  THEN CAST(TotalConsumption AS REAL)
                  ELSE 0
                END
              ) as gas2021
       FROM public_energy_monthly_bps
       WHERE AccountNumber IS NOT NULL AND TRIM(AccountNumber) != ''
         AND StreetAddress IS NOT NULL AND TRIM(StreetAddress) != ''
       GROUP BY AccountNumber, EnergyTypeName, StreetAddress`,
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    accountNumber: String(r.acct || ""),
    siteName: String(r.site || "").trim(),
    energyType: String(r.typ || ""),
    streetAddress: String(r.street || ""),
    consumption: num(r.cons),
    gas2021: num(r.gas2021),
  }));
}

function rowsMatchingFragment(
  rows: EnergyAccountRow[],
  addressFragment: string,
): EnergyAccountRow[] {
  const frag = addressFragment.toLowerCase();
  if (!frag) return [];
  return rows.filter((r) => r.streetAddress.toLowerCase().includes(frag));
}

function scoreAccountMap(
  addressFragment: string,
  matched: EnergyAccountRow[],
  entity: BuildingEntity | null,
): AccountMapResult {
  const gas = new Map<string, { site: string; cons: number }>();
  const all = new Set<string>();
  const sites = new Set<string>();
  let gas2021 = 0;
  let gasTotal = 0;

  for (const r of matched) {
    if (r.accountNumber) all.add(r.accountNumber);
    if (r.siteName) sites.add(r.siteName);
    const isGas = r.energyType.toLowerCase().includes("gas");
    if (isGas && r.accountNumber) {
      const cur = gas.get(r.accountNumber) || { site: r.siteName, cons: 0 };
      cur.cons += r.consumption;
      if (r.siteName) cur.site = r.siteName;
      gas.set(r.accountNumber, cur);
      gasTotal += r.consumption;
      gas2021 += r.gas2021;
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
    // No match is a data gap, not a shared-meter HOLD.
    confidence = 0.1;
    tier = "medium";
    warning = "No utility rows matched this address fragment.";
  } else if (gasAccounts > 1 || siteNames.length > 1) {
    confidence = 0.2;
    tier = "low";
    warning =
      "Multiple utility accounts / site names share this address. Do not attribute a spike to one boiler — queue for Public Facilities account map (never auto-merge).";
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
      citePublic({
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

/**
 * DOE energy-data guidance: match meters to assets; flag multi-meter / shared-meter.
 * MDM guidance: probabilistic match ranks review queue — never auto-merges.
 */
export function mapAccountsForBuilding(
  buildingId: string,
  energyRows?: EnergyAccountRow[],
): AccountMapResult {
  const entity = getEntity(buildingId);
  const fragment =
    entity?.street.fragment ||
    (entity?.address ? tokenize(entity.address)[0] : "") ||
    buildingId;
  if (energyRows) {
    return scoreAccountMap(fragment, rowsMatchingFragment(energyRows, fragment), entity);
  }
  return mapAccounts(fragment, entity);
}

export function mapAccounts(
  addressFragment: string,
  entity: BuildingEntity | null = null,
): AccountMapResult {
  // Prefer warehouse energy summary when warm (avoids 150k-row scans).
  try {
    const wh = getWarehouse();
    const has = wh
      .prepare(
        `SELECT 1 as ok FROM sqlite_master WHERE type='table' AND name='k12_energy_accounts'`,
      )
      .get() as { ok: number } | undefined;
    if (has?.ok) {
      const like = `%${addressFragment}%`;
      const rows = wh
        .prepare(
          `SELECT account_number as accountNumber, site_name as siteName,
                  energy_type as energyType, street_address as streetAddress,
                  consumption, gas_2021 as gas2021
           FROM k12_energy_accounts
           WHERE street_address LIKE ?`,
        )
        .all(like) as EnergyAccountRow[];
      return scoreAccountMap(addressFragment, rows, entity);
    }
  } catch {
    /* fall through to source */
  }

  const db = getSource();
  const like = `%${addressFragment}%`;
  const rows = db
    .prepare(
      `SELECT AccountNumber as acct, SiteName as site, EnergyTypeName as typ,
              StreetAddress as street, InvoiceDate as dt, TotalConsumption as cons
       FROM public_energy_monthly_bps
       WHERE StreetAddress LIKE ?`,
    )
    .all(like) as Record<string, unknown>[];

  const asEnergy: EnergyAccountRow[] = [];
  const byKey = new Map<string, EnergyAccountRow>();
  for (const r of rows) {
    const accountNumber = String(r.acct || "");
    const siteName = String(r.site || "").trim();
    const energyType = String(r.typ || "");
    const streetAddress = String(r.street || "");
    const key = `${accountNumber}|${energyType}|${streetAddress}`;
    const cons = num(r.cons);
    const dt = String(r.dt || "");
    const cur = byKey.get(key) || {
      accountNumber,
      siteName,
      energyType,
      streetAddress,
      consumption: 0,
      gas2021: 0,
    };
    cur.consumption += cons;
    if (/\b2021\b/.test(dt) && energyType.toLowerCase().includes("gas")) {
      cur.gas2021 += cons;
    }
    if (siteName) cur.siteName = siteName;
    byKey.set(key, cur);
  }
  for (const v of byKey.values()) asEnergy.push(v);
  return scoreAccountMap(addressFragment, asEnergy, entity);
}

/** Live fallback — prefer multiAccountBoardFromWarehouse after materialize. */
export function multiAccountBoard(limit = 20): MultiAccountBoardRow[] {
  const entities = listEntities().filter((e) => e.street.fragment);
  const energy = loadEnergyAccountAggregate();
  const scored = entities.map((e) => {
    const m = mapAccountsForBuilding(e.id, energy);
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
