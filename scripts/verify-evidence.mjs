/**
 * Source-class / SIMULATED laundering guards.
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

const failed = checks.filter((c) => !c.ok);
if (failed.length) {
  console.error(`\n${failed.length} evidence verification failure(s)`);
  process.exit(1);
}
console.log(`\n${checks.length} evidence checks passed.`);
