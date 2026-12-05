const baseUrl = process.env.K12_BASE || "http://127.0.0.1:3847";
const paths = [
  "/api/health",
  "/api/overview",
  "/api/desk",
  "/api/neighborhoods",
  "/api/audit",
  "/api/pareto",
  "/api/debt?n=10",
  "/api/fuse?buildingId=BPS-097",
  "/api/student-hours",
  "/api/promise",
  "/api/meter?buildingId=BPS-079",
  "/api/meter?board=multi",
  "/api/buildings",
  "/api/buildings/BPS-097",
  "/api/briefs",
  "/api/briefs/district-desk",
  "/api/slips",
  "/api/entities",
  "/api/entities/BPS-097",
  "/api/explain?buildingId=BPS-097",
  "/api/signals",
  "/api/msba",
  "/api/evidence",
  "/api/lineage",
  "/api/glossary",
];

const checks = [];
function assert(name, cond, detail) {
  checks.push({ name, ok: !!cond, detail });
  if (!cond) console.error("FAIL", name, detail ?? "");
  else console.log("ok  ", name, detail ?? "");
}

for (const path of paths) {
  try {
    const res = await fetch(`${baseUrl}${path}`);
    const text = await res.text();
    let jsonOk = false;
    try {
      JSON.parse(text);
      jsonOk = true;
    } catch {
      jsonOk = false;
    }
    assert(`${path} → 200 JSON`, res.status === 200 && jsonOk, `status=${res.status} bytes=${text.length}`);
  } catch (e) {
    assert(`${path} → 200 JSON`, false, e?.message || String(e));
  }
}

// Claim index: pick a real slip claim
try {
  const slips = await fetch(`${baseUrl}/api/slips`).then((r) => r.json());
  const list = slips.slips || [];
  const claimId = list[0]?.claim?.claimId;
  assert("Have slip claimId", !!claimId, claimId);
  if (claimId) {
    const ev = await fetch(`${baseUrl}/api/evidence?claimId=${claimId}`).then((r) => r.json());
    assert("Evidence resolves slip claim", ev.found === true, JSON.stringify(ev).slice(0, 120));
  }
  const overview = await fetch(`${baseUrl}/api/overview`).then((r) => r.json());
  assert(
    "Overview includes signals.pressureTop",
    Array.isArray(overview.signals?.pressureTop) && overview.signals.pressureTop.length >= 5,
    String(overview.signals?.pressureTop?.length),
  );
  assert("Overview integrity ok", overview.integrity?.ok === true, overview.integrity?.issues);
  const desk = await fetch(`${baseUrl}/api/desk`).then((r) => r.json());
  const withPulse = (desk.queue || []).filter((q) => q.buildingId && q.pulse);
  assert("Desk items carry pulse", withPulse.length >= 5, `n=${withPulse.length}`);
} catch (e) {
  assert("Contract smoke extras", false, e?.message || String(e));
}

// Rebuild must default-deny without token
try {
  const denied = await fetch(`${baseUrl}/api/rebuild`, { method: "POST" });
  assert("Rebuild rejects missing token", denied.status === 401, `status=${denied.status}`);
  const getMeta = await fetch(`${baseUrl}/api/rebuild`);
  const gm = await getMeta.json();
  assert("GET rebuild is meta-only", getMeta.status === 200 && gm.rebuilt === false, JSON.stringify(gm).slice(0, 120));
  const lineage = await fetch(`${baseUrl}/api/lineage`).then((r) => r.json());
  assert(
    "Lineage has source census",
    lineage.tables?.byClass?.public >= 1 && lineage.schemaVersion === 4,
    JSON.stringify(lineage.tables?.byClass),
  );
} catch (e) {
  assert("Rebuild/lineage auth contract", false, e?.message || String(e));
}

const failed = checks.filter((c) => !c.ok);
if (failed.length) {
  console.error(`\n${failed.length} API matrix failure(s)`);
  process.exit(1);
}
console.log(`\n${checks.length} API matrix checks passed.`);
