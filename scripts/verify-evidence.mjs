/**
 * Source-class / SIMULATED laundering guards + explain/signals smoke.
 * Mirrors lib/backend/source-class.ts rules without a TS loader.
 */

function classifyTable(table) {
  if (!table) return null;
  const t = table.toLowerCase();
  if (t.startsWith("simulated_")) return "simulated";
  if (t.startsWith("public_")) return "public";
  if (t.startsWith("derived_")) return "derived";
  if (t.startsWith("k12_")) return "computed";
  return null;
}

function coerceSourceClass(sourceClass, table) {
  if (classifyTable(table) === "simulated") return "simulated";
  const inferred = classifyTable(table);
  if (
    (inferred === "public" ||
      inferred === "derived" ||
      inferred === "computed") &&
    sourceClass === "simulated"
  ) {
    return inferred;
  }
  return sourceClass;
}

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, ok: !!cond, detail });
  if (!cond) console.error("FAIL", name, detail ?? "");
  else console.log("ok  ", name, detail ?? "");
}

assert(
  "simulated_ table classifies as simulated",
  classifyTable("simulated_work_orders") === "simulated",
  classifyTable("simulated_work_orders"),
);
assert(
  "public_ stays public",
  classifyTable("public_capital_plan_fy27") === "public",
  classifyTable("public_capital_plan_fy27"),
);
assert(
  "coerce blocks simulated→public laundering",
  coerceSourceClass("public", "simulated_cost_options") === "simulated",
  coerceSourceClass("public", "simulated_cost_options"),
);
assert(
  "coerce repairs mislabeled public table",
  coerceSourceClass("simulated", "public_energy_monthly_bps") === "public",
  coerceSourceClass("simulated", "public_energy_monthly_bps"),
);

const baseUrl = process.env.K12_BASE || "http://127.0.0.1:3847";
try {
  const slips = await fetch(`${baseUrl}/api/slips`).then((r) => r.json());
  const list = slips.slips || slips || [];
  let simulatedHits = 0;
  for (const s of Array.isArray(list) ? list : []) {
    const ev = s.claim?.evidence || [];
    for (const e of ev) {
      if (
        e.sourceClass === "simulated" ||
        String(e.table || "").startsWith("simulated_")
      ) {
        simulatedHits++;
      }
    }
  }
  assert(
    "Slip claims free of SIMULATED evidence",
    simulatedHits === 0,
    `hits=${simulatedHits} slips=${list.length}`,
  );
} catch (e) {
  assert(
    "Slip claims free of SIMULATED evidence",
    false,
    e?.message || String(e),
  );
}

try {
  const expl = await fetch(`${baseUrl}/api/explain?buildingId=BPS-097`).then(
    (r) => r.json(),
  );
  assert(
    "Explain Mel King has summary + attribution",
    typeof expl.summary === "string" &&
      expl.summary.length > 40 &&
      Array.isArray(expl.fusion?.attributions) &&
      expl.fusion.attributions.length >= 3,
    `summary=${String(expl.summary || "").slice(0, 80)} attrs=${expl.fusion?.attributions?.length}`,
  );
  assert(
    "Explain Mel enrollment falling",
    expl.signals?.enrollment?.direction === "falling",
    expl.signals?.enrollment?.direction,
  );
  assert(
    "Explain includes BuildBPS systems",
    (expl.signals?.systems?.length || 0) >= 5,
    String(expl.signals?.systems?.length),
  );
  assert(
    "Explain Trap overlay labeled SIMULATED",
    expl.signals?.trap?.label === "SIMULATED",
    expl.signals?.trap?.label,
  );
  assert(
    "Explain has plain/desk/technical layers",
    expl.layers?.audiences?.plain?.inShort &&
      expl.layers?.audiences?.desk?.ask &&
      expl.layers?.audiences?.technical?.method &&
      expl.layers?.principle === "layer_presentation_not_truth",
    JSON.stringify(expl.layers?.audiences?.plain || {}).slice(0, 120),
  );
  const plainView = await fetch(
    `${baseUrl}/api/explain?buildingId=BPS-097&audience=plain`,
  ).then((r) => r.json());
  assert(
    "Explain audience=plain view",
    plainView.audience === "plain" &&
      typeof plainView.view?.inShort === "string" &&
      Array.isArray(plainView.whatWouldChange),
    JSON.stringify(plainView.view || {}).slice(0, 100),
  );
  const gloss = await fetch(`${baseUrl}/api/glossary`).then((r) => r.json());
  assert(
    "Glossary multi-audience entries",
    (gloss.count || 0) >= 6 && gloss.entries?.[0]?.plain && gloss.entries?.[0]?.technical,
    String(gloss.count),
  );
  const msba = await fetch(`${baseUrl}/api/msba`).then((r) => r.json());
  assert(
    "MSBA Boston portfolio loaded",
    (msba.count || 0) >= 20 && (msba.linked || 0) >= 5,
    `count=${msba.count} linked=${msba.linked}`,
  );
  const board = await fetch(`${baseUrl}/api/signals?limit=10`).then((r) =>
    r.json(),
  );
  assert(
    "District signal board rows",
    (board.rows?.length || 0) >= 8,
    String(board.rows?.length),
  );
} catch (e) {
  assert("Explain/signals live smoke", false, e?.message || String(e));
}

const failed = checks.filter((c) => !c.ok);
if (failed.length) {
  console.error(`\n${failed.length} evidence verification failure(s)`);
  process.exit(1);
}
console.log(`\n${checks.length} evidence checks passed.`);
