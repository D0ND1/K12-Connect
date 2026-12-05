"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type LensState = "gap" | "check" | "holds";
type Lens = { state: LensState; title: string; body: string };

type Brief = {
  id: string;
  kind: "building" | "district" | "trap" | "lane";
  pin?: boolean;
  lane?: string;
  title: string;
  kicker: string;
  summary: string;
  ask: string;
  window: string;
  students: number;
  studentHours: number;
  lowIncomePct: number | null;
  who: string;
  whoDetail: string;
  promise: Lens;
  kids: Lens;
  meter: Lens;
  sources: { label: string; href?: string; detail: string }[];
  computedFrom: string[];
};

type Board = {
  neighborhoods: {
    neighborhood: string;
    students: number;
    pressure: number;
    collapses: number;
    studentHours: number;
  }[];
  collapses: {
    id: string;
    title: string;
    deltaPct: number | null;
    students: number;
    neighborhood: string | null;
  }[];
  grows: {
    id: string;
    title: string;
    moneyTo: number | null;
    neighborhood: string | null;
  }[];
  queueTop: {
    id: string;
    lane: string;
    title: string;
    priority: number;
    students: number;
  }[];
  hoursBoard: {
    id: string;
    name: string;
    students: number;
    studentHours: number;
    severity: number;
    neighborhood: string | null;
    lowIncomePct: number | null;
  }[];
};

type Payload = {
  product: {
    name: string;
    line: string;
    close: string;
    builtOn: string;
    warehouseVersion?: string;
    district: {
      students: number;
      buildings?: number;
      collapses?: number;
      grows?: number;
      meterHolds?: number;
      frontierSize?: number;
      unnamedTotal: number;
      unnamedTitle: string;
      eventMapPresent: boolean;
      eventMapEducationDeduped: number;
      medianEui: number;
      topNeighborhoods?: { name: string; students: number; pressure: number }[];
    };
  };
  briefs: Brief[];
  board: Board;
};

type FilterId =
  | "all"
  | "building"
  | "district"
  | "trap"
  | "collapse"
  | "grow"
  | "debt"
  | "meter_hold"
  | "transition";

function money(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) {
    const m = Math.round((n / 1_000_000) * 100) / 100;
    if (Number.isInteger(m)) return `$${m.toFixed(0)}M`;
    return `$${m.toFixed(2).replace(/0$/, "")}M`;
  }
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${n.toLocaleString("en-US")}`;
}

function num(n: number): string {
  return n.toLocaleString("en-US");
}

function lensTone(state: LensState) {
  if (state === "gap") return "border-[#8c3b24]/40 bg-[#f8efe8] text-[#5c2414]";
  if (state === "check") return "border-[#8a5a12]/35 bg-[#fbf6ea] text-[#5a3a0c]";
  return "border-[#3e4f2a]/30 bg-[#f3f6ee] text-[#2a3a1c]";
}

function lensWord(state: LensState) {
  if (state === "gap") return "Gap";
  if (state === "check") return "Check";
  return "Holds";
}

function kindTone(kind: Brief["kind"]) {
  if (kind === "trap") return "bg-[#3f3a36] text-[#f6f1ea]";
  if (kind === "district") return "bg-[#1f4d45] text-[#f3faf7]";
  if (kind === "lane") return "bg-[#3d4a5c] text-[#eef3f8]";
  return "bg-[#8c3b24] text-[#f8f1e8]";
}

function kindLabel(kind: Brief["kind"]) {
  if (kind === "trap") return "Meter hold";
  if (kind === "district") return "District";
  if (kind === "lane") return "Lane";
  return "Building";
}

function laneLabel(lane?: string) {
  if (!lane) return null;
  return lane.replace(/_/g, " ");
}

function briefText(product: Payload["product"], item: Brief) {
  return [
    `${product.name} — capital desk memo`,
    `Checked: ${product.builtOn}`,
    "",
    item.title,
    item.kicker,
    "",
    "ASK",
    item.ask,
    "",
    "TO",
    item.who,
    item.whoDetail,
    "",
    "NUMBERS",
    `Students: ${num(item.students)}`,
    item.lowIncomePct != null ? `Low-income share: ${item.lowIncomePct}%` : null,
    item.studentHours > 0 ? `Student-hours: ${num(item.studentHours)}` : null,
    `Window: ${item.window}`,
    "",
    "PROMISE",
    `[${lensWord(item.promise.state)}] ${item.promise.body}`,
    "",
    "KIDS",
    `[${lensWord(item.kids.state)}] ${item.kids.body}`,
    "",
    "METER",
    `[${lensWord(item.meter.state)}] ${item.meter.body}`,
    "",
    "COMPUTED FROM",
    item.computedFrom.join(", "),
    "",
    "SOURCES",
    ...item.sources.map((s) =>
      s.href ? `- ${s.label}: ${s.detail} (${s.href})` : `- ${s.label}: ${s.detail}`,
    ),
    "",
    product.close,
  ]
    .filter((line) => line != null)
    .join("\n");
}

export function Desk() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterId>("all");
  const [selectedId, setSelectedId] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/briefs");
        if (!res.ok) throw new Error(`API ${res.status}`);
        const json = (await res.json()) as Payload;
        if (cancelled) return;
        setData(json);
        setSelectedId(
          json.briefs.find((b) => b.id === "district-desk")?.id ||
            json.briefs.find((b) => b.pin)?.id ||
            json.briefs[0]?.id ||
            "",
        );
        setError(null);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load briefs");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    if (!data) return [];
    return data.briefs.filter((b) => {
      if (filter === "all") return true;
      if (filter === "collapse" || filter === "grow" || filter === "debt" || filter === "meter_hold" || filter === "transition") {
        return b.lane === filter || b.id.startsWith(`${filter}-`);
      }
      return b.kind === filter;
    });
  }, [data, filter]);

  const selected =
    visible.find((c) => c.id === selectedId) ??
    data?.briefs.find((c) => c.id === selectedId) ??
    visible[0] ??
    null;

  async function copyBrief() {
    if (!data || !selected) return;
    try {
      await navigator.clipboard.writeText(briefText(data.product, selected));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[#f7f1e6] text-[#4a3f32]">
        <p className="font-[family-name:var(--font-fraunces)] text-2xl">
          Loading district capital desk…
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 bg-[#f7f1e6] px-6 text-center text-[#5c2414]">
        <p className="font-[family-name:var(--font-fraunces)] text-2xl">
          K12-Connect could not load the live brief API.
        </p>
        <p className="max-w-md text-sm">{error}</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  const { product, board } = data;
  const d = product.district;

  return (
    <div className="relative min-h-full overflow-hidden bg-[radial-gradient(120%_80%_at_10%_-10%,#f3e6d4_0%,transparent_55%),radial-gradient(90%_70%_at_100%_0%,#d9e4dc_0%,transparent_45%),linear-gradient(180deg,#f7f1e6_0%,#efe6d6_40%,#e7ecdf_100%)] text-[#2a2218]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cpath d='M0 60h120M60 0v120' stroke='%232a2218' stroke-width='0.6'/%3E%3C/svg%3E\")",
        }}
      />

      <header className="relative border-b border-[#2a2218]/12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <p className="font-[family-name:var(--font-fraunces)] text-5xl font-semibold tracking-tight text-[#1c1712] sm:text-6xl">
                {product.name}
              </p>
              <p className="mt-3 max-w-2xl text-lg leading-snug text-[#4a3f32] sm:text-xl">
                {product.line}
              </p>
            </div>
            <div className="text-right text-sm text-[#5a4d3e]">
              <p className="font-medium">District desk · multi-lane queue</p>
              <p className="font-mono text-xs tracking-wide">
                warehouse {product.warehouseVersion || "—"} · {product.builtOn}
              </p>
              <p className="mt-2">
                <a
                  href="/prototype/index.html"
                  className="font-medium text-[#1f4d45] underline decoration-[#1f4d45]/30 underline-offset-2 hover:decoration-[#1f4d45]"
                >
                  School health UX
                </a>
                {" · "}
                <a
                  href="/prototype/integrity.html"
                  className="font-medium text-[#1f4d45] underline decoration-[#1f4d45]/30 underline-offset-2 hover:decoration-[#1f4d45]"
                >
                  Data integrity
                </a>
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Unnamed promise"
              value={money(d.unnamedTotal)}
              detail={
                d.eventMapPresent
                  ? "still on event map"
                  : "missing from event map — must name schools"
              }
            />
            <Stat
              label="Collapse signals"
              value={String(d.collapses ?? "—")}
              detail={`${d.grows ?? "—"} grows · ${d.frontierSize ?? "—"} on Pareto frontier`}
            />
            <Stat
              label="Kids on roster"
              value={num(d.students)}
              detail={`${d.buildings ?? "—"} buildings · pressure by neighborhood`}
            />
            <Stat
              label="Meter HOLDs"
              value={String(d.meterHolds ?? "—")}
              detail={`median EUI ${d.medianEui} · map before you chart`}
            />
          </div>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)] lg:px-8 lg:py-8">
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "Full desk"],
                ["collapse", "Collapses"],
                ["grow", "Grows"],
                ["debt", "Promise debt"],
                ["meter_hold", "Meter HOLDs"],
                ["transition", "Transitions"],
                ["district", "District"],
                ["building", "Buildings"],
              ] as const
            ).map(([id, label]) => (
              <Button
                key={id}
                size="sm"
                variant={filter === id ? "default" : "outline"}
                onClick={() => setFilter(id)}
                className="rounded-md"
              >
                {label}
              </Button>
            ))}
          </div>

          <ul className="space-y-2">
            {visible.map((item) => {
              const active = item.id === selected?.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full rounded-lg border px-3 py-3 text-left transition ${
                      active
                        ? "border-[#2a2218]/35 bg-[#fffdf8] shadow-[0_10px_30px_-18px_rgba(42,34,24,0.55)]"
                        : "border-[#2a2218]/10 bg-[#fffdf8]/70 hover:border-[#2a2218]/25 hover:bg-[#fffdf8]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge className={`${kindTone(item.kind)} border-0`}>
                            {kindLabel(item.kind)}
                          </Badge>
                          {item.lane ? (
                            <Badge className="border-0 bg-[#2a2218]/10 text-[#2a2218]">
                              {laneLabel(item.lane)}
                            </Badge>
                          ) : null}
                          {item.pin ? (
                            <Badge className="border-0 bg-[#1f4d45] text-[#f3faf7]">
                              Desk pin
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-2 font-[family-name:var(--font-fraunces)] text-lg leading-tight text-[#1c1712]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-sm text-[#5a4d3e]">{item.kicker}</p>
                      </div>
                      <div className="shrink-0 text-right font-mono text-[11px] leading-relaxed text-[#5a4d3e]">
                        <div>{num(item.students)} kids</div>
                        {item.studentHours > 0 ? (
                          <div>{num(item.studentHours)} hrs</div>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3 flex gap-1.5">
                      <MiniLens state={item.promise.state} label="P" />
                      <MiniLens state={item.kids.state} label="K" />
                      <MiniLens state={item.meter.state} label="M" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="grid gap-3">
            <SidePanel title="Neighborhood pressure">
              <ol className="space-y-1.5">
                {board.neighborhoods.slice(0, 6).map((n, i) => (
                  <li
                    key={n.neighborhood}
                    className="flex items-baseline justify-between gap-3 border-b border-[#2a2218]/8 py-1.5 text-sm last:border-0"
                  >
                    <span className="text-[#5a4d3e]">
                      <span className="font-mono text-xs">{i + 1}.</span>{" "}
                      {n.neighborhood}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-[#2a2218]">
                      {num(n.students)} · p{n.pressure}
                    </span>
                  </li>
                ))}
              </ol>
            </SidePanel>

            <SidePanel title="Collapse board">
              <ol className="space-y-1.5">
                {board.collapses.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-baseline justify-between gap-3 border-b border-[#2a2218]/8 py-1.5 text-sm last:border-0"
                  >
                    <button
                      type="button"
                      className="text-left text-[#5a4d3e] hover:text-[#1c1712]"
                      onClick={() => setSelectedId(c.id)}
                    >
                      {c.title}
                    </button>
                    <span className="shrink-0 font-mono text-xs text-[#8c3b24]">
                      {c.deltaPct != null ? `${c.deltaPct}%` : "—"}
                    </span>
                  </li>
                ))}
              </ol>
            </SidePanel>

            <SidePanel title="Queue priority">
              <ol className="space-y-1.5">
                {board.queueTop.map((q, i) => (
                  <li
                    key={q.id}
                    className="flex items-baseline justify-between gap-3 border-b border-[#2a2218]/8 py-1.5 text-sm last:border-0"
                  >
                    <button
                      type="button"
                      className="text-left text-[#5a4d3e] hover:text-[#1c1712]"
                      onClick={() => setSelectedId(q.id)}
                    >
                      <span className="font-mono text-xs">{i + 1}.</span>{" "}
                      {q.title}
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-wide text-[#8a5a12]">
                        {q.lane}
                      </span>
                    </button>
                    <span className="shrink-0 font-mono text-xs text-[#2a2218]">
                      {q.priority}
                    </span>
                  </li>
                ))}
              </ol>
            </SidePanel>
          </div>
        </section>

        {selected ? (
          <section className="rounded-xl border border-[#2a2218]/15 bg-[#fffdf8]/90 p-4 shadow-[0_24px_60px_-36px_rgba(42,34,24,0.65)] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={`${kindTone(selected.kind)} border-0`}>
                    {kindLabel(selected.kind)}
                  </Badge>
                  {selected.lane ? (
                    <Badge className="border-0 bg-[#2a2218]/10 text-[#2a2218]">
                      {laneLabel(selected.lane)}
                    </Badge>
                  ) : null}
                </div>
                <h1 className="mt-3 font-[family-name:var(--font-fraunces)] text-3xl leading-tight text-[#1c1712] sm:text-4xl">
                  {selected.title}
                </h1>
                <p className="mt-2 text-base text-[#4a3f32]">{selected.kicker}</p>
              </div>
              <Button onClick={copyBrief} className="rounded-md">
                {copied ? "Copied" : "Copy brief"}
              </Button>
            </div>

            <p className="mt-5 text-[15px] leading-relaxed text-[#2a2218]">
              {selected.summary}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <LensPanel lens={selected.promise} />
              <LensPanel lens={selected.kids} />
              <LensPanel lens={selected.meter} />
            </div>

            <div className="mt-6 grid gap-4 border-t border-[#2a2218]/10 pt-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5a4d3e]">
                  Ask
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-[#1c1712]">
                  {selected.ask}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5a4d3e]">
                  Who can still answer
                </p>
                <p className="mt-2 text-[15px] font-medium text-[#1c1712]">
                  {selected.who}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#4a3f32]">
                  {selected.whoDetail}
                </p>
                <p className="mt-3 text-sm text-[#5a4d3e]">
                  <span className="font-medium text-[#2a2218]">Window:</span>{" "}
                  {selected.window}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 border-t border-[#2a2218]/10 pt-5 sm:grid-cols-3">
              <Metric label="Students" value={num(selected.students)} />
              <Metric
                label="Student-hours"
                value={selected.studentHours > 0 ? num(selected.studentHours) : "—"}
              />
              <Metric
                label="Low-income"
                value={
                  selected.lowIncomePct != null ? `${selected.lowIncomePct}%` : "—"
                }
              />
            </div>

            <div className="mt-6 border-t border-[#2a2218]/10 pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5a4d3e]">
                Sources · computed from
              </p>
              <p className="mt-2 font-mono text-xs text-[#5a4d3e]">
                {selected.computedFrom.join(" · ")}
              </p>
              <ul className="mt-3 space-y-2">
                {selected.sources.map((source) => (
                  <li
                    key={`${source.label}-${source.detail}`}
                    className="text-sm leading-relaxed text-[#4a3f32]"
                  >
                    <span className="font-medium text-[#1c1712]">
                      {source.label}.
                    </span>{" "}
                    {source.detail}
                    {source.href ? (
                      <>
                        {" "}
                        <a
                          href={source.href}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-[#2a2218]/30 underline-offset-2 hover:decoration-[#2a2218]"
                        >
                          Open
                        </a>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-8 border-t border-[#2a2218]/10 pt-4 font-[family-name:var(--font-fraunces)] text-lg text-[#1c1712]">
              {product.close}
            </p>
          </section>
        ) : null}
      </main>
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-lg border border-[#2a2218]/12 bg-[#fffdf8]/75 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5a4d3e]">
        {label}
      </p>
      <p className="mt-1 font-[family-name:var(--font-fraunces)] text-2xl text-[#1c1712]">
        {value}
      </p>
      <p className="mt-1 text-sm leading-snug text-[#5a4d3e]">{detail}</p>
    </div>
  );
}

function SidePanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-[#2a2218]/12 bg-[#fffdf8]/80 p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5a4d3e]">
        {title}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function MiniLens({ state, label }: { state: LensState; label: string }) {
  const color =
    state === "gap"
      ? "bg-[#8c3b24] text-[#f8f1e8]"
      : state === "check"
        ? "bg-[#8a5a12] text-[#fbf6ea]"
        : "bg-[#3e4f2a] text-[#f4f8ef]";
  return (
    <span
      className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 font-mono text-[10px] font-semibold ${color}`}
      title={`${label}: ${lensWord(state)}`}
    >
      {label}:{lensWord(state)[0]}
    </span>
  );
}

function LensPanel({ lens }: { lens: Lens }) {
  return (
    <div className={`rounded-lg border p-3 ${lensTone(lens.state)}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-[family-name:var(--font-fraunces)] text-lg">
          {lens.title}
        </p>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
          {lensWord(lens.state)}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed opacity-95">{lens.body}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-[#2a2218]/4 px-3 py-2">
      <p className="text-[11px] uppercase tracking-[0.12em] text-[#5a4d3e]">
        {label}
      </p>
      <p className="mt-1 font-mono text-sm text-[#1c1712]">{value}</p>
    </div>
  );
}
