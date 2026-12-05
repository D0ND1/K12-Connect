"use client";

import { useEffect, useMemo, useState } from "react";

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

function lensWord(state: LensState) {
  if (state === "gap") return "Gap";
  if (state === "check") return "Check";
  return "Holds";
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
      if (
        filter === "collapse" ||
        filter === "grow" ||
        filter === "debt" ||
        filter === "meter_hold" ||
        filter === "transition"
      ) {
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
      <div className="k12-page">
        <ShellNav current="desk" />
        <header className="k12-hero text-center sm:text-left">
          <p className="m-0 text-[0.95rem] font-extrabold tracking-[0.01em]">
            District capital desk
          </p>
          <h1 className="m-0 text-[1.85rem] font-extrabold leading-[1.15] tracking-[-0.03em] sm:text-[2.4rem]">
            K12-Connect
          </h1>
          <p className="m-0 text-[1.05rem] font-bold text-[var(--ink)]/80">
            Loading live Boston ledgers…
          </p>
        </header>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="k12-page">
        <ShellNav current="desk" />
        <div className="k12-card border-[rgba(180,60,30,0.2)] bg-[#ffe8e0] px-5 py-8 text-center text-[#7a2a12]">
          <p className="text-xl font-extrabold">Could not load the live brief API.</p>
          <p className="mt-2 text-sm font-bold opacity-90">{error}</p>
          <button
            type="button"
            className="k12-pill mt-5 data-[active=true]:shadow-none"
            data-active="true"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { product, board } = data;
  const d = product.district;

  return (
    <div className="k12-page">
      <ShellNav current="desk" />

      <header className="k12-hero animate-in fade-in duration-500 text-center sm:text-left">
        <p className="m-0 text-[0.95rem] font-extrabold tracking-[0.01em]">
          District capital desk
        </p>
        <h1 className="m-0 text-[1.85rem] font-extrabold leading-[1.15] tracking-[-0.03em] sm:text-[2.4rem]">
          {product.name}
        </h1>
        <p className="mx-auto m-0 max-w-2xl text-[1.05rem] font-bold leading-snug text-[var(--ink)]/90 sm:mx-0">
          {product.line}
        </p>
        <p className="m-0 pt-1 text-sm font-bold text-[var(--ink)]/75">
          warehouse {product.warehouseVersion || "—"} · {product.builtOn}
        </p>
        <div className="mt-3 grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
      </header>

      <main className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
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
              <button
                key={id}
                type="button"
                className="k12-pill"
                data-active={filter === id}
                onClick={() => setFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <ul className="m-0 grid list-none gap-3 p-0">
            {visible.map((item, idx) => {
              const active = item.id === selected?.id;
              return (
                <li
                  key={item.id}
                  className="animate-in fade-in slide-in-from-bottom-2 duration-300"
                  style={{ animationDelay: `${Math.min(idx, 8) * 30}ms` }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`k12-card w-full px-4 py-4 text-left transition ${
                      active
                        ? "shadow-[0_16px_36px_rgba(90,48,16,0.14)]"
                        : "hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(90,48,16,0.12)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap gap-2">
                          <Chip>{kindLabel(item.kind)}</Chip>
                          {item.lane ? <Chip soft>{laneLabel(item.lane)}</Chip> : null}
                          {item.pin ? <Chip accent>Desk pin</Chip> : null}
                        </div>
                        <p className="mt-2 text-[1.12rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-sm font-bold text-[var(--muted-ink)]">
                          {item.kicker}
                        </p>
                      </div>
                      <div className="shrink-0 text-right text-xs font-extrabold tabular-nums text-[var(--muted-ink)]">
                        <div>{num(item.students)} kids</div>
                        {item.studentHours > 0 ? (
                          <div>{num(item.studentHours)} hrs</div>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <MiniLens state={item.promise.state} label="Promise" />
                      <MiniLens state={item.kids.state} label="Kids" />
                      <MiniLens state={item.meter.state} label="Meter" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="grid gap-3">
            <SidePanel title="Neighborhood pressure">
              <ol className="m-0 space-y-1.5 p-0">
                {board.neighborhoods.slice(0, 6).map((n, i) => (
                  <li
                    key={n.neighborhood}
                    className="flex list-none items-baseline justify-between gap-3 border-b border-[var(--line)] py-1.5 text-sm last:border-0"
                  >
                    <span className="font-bold text-[var(--muted-ink)]">
                      <span className="tabular-nums text-xs">{i + 1}.</span>{" "}
                      {n.neighborhood}
                    </span>
                    <span className="shrink-0 tabular-nums text-xs font-extrabold text-[var(--ink)]">
                      {num(n.students)} · p{n.pressure}
                    </span>
                  </li>
                ))}
              </ol>
            </SidePanel>

            <SidePanel title="Collapse board">
              <ol className="m-0 space-y-1.5 p-0">
                {board.collapses.map((c) => (
                  <li
                    key={c.id}
                    className="flex list-none items-baseline justify-between gap-3 border-b border-[var(--line)] py-1.5 text-sm last:border-0"
                  >
                    <button
                      type="button"
                      className="text-left font-bold text-[var(--muted-ink)] hover:text-[var(--ink)]"
                      onClick={() => setSelectedId(c.id)}
                    >
                      {c.title}
                    </button>
                    <span className="shrink-0 tabular-nums text-xs font-extrabold text-[#9a3412]">
                      {c.deltaPct != null ? `${c.deltaPct}%` : "—"}
                    </span>
                  </li>
                ))}
              </ol>
            </SidePanel>

            <SidePanel title="Queue priority">
              <ol className="m-0 space-y-1.5 p-0">
                {board.queueTop.map((q, i) => (
                  <li
                    key={q.id}
                    className="flex list-none items-baseline justify-between gap-3 border-b border-[var(--line)] py-1.5 text-sm last:border-0"
                  >
                    <button
                      type="button"
                      className="text-left font-bold text-[var(--muted-ink)] hover:text-[var(--ink)]"
                      onClick={() => setSelectedId(q.id)}
                    >
                      <span className="tabular-nums text-xs">{i + 1}.</span> {q.title}
                      <span className="ml-2 text-[10px] font-extrabold uppercase tracking-wide text-[#9a3412]/80">
                        {q.lane}
                      </span>
                    </button>
                    <span className="shrink-0 tabular-nums text-xs font-extrabold text-[var(--ink)]">
                      {q.priority}
                    </span>
                  </li>
                ))}
              </ol>
            </SidePanel>
          </div>
        </section>

        {selected ? (
          <section className="k12-card animate-in fade-in slide-in-from-right-2 duration-400 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-2xl">
                <div className="flex flex-wrap gap-2">
                  <Chip>{kindLabel(selected.kind)}</Chip>
                  {selected.lane ? <Chip soft>{laneLabel(selected.lane)}</Chip> : null}
                </div>
                <h2 className="mt-3 text-[1.7rem] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-[2rem]">
                  {selected.title}
                </h2>
                <p className="mt-2 text-base font-bold text-[var(--muted-ink)]">
                  {selected.kicker}
                </p>
              </div>
              <button
                type="button"
                className="k12-pill"
                data-active="true"
                onClick={copyBrief}
              >
                {copied ? "Copied" : "Copy brief"}
              </button>
            </div>

            <p className="mt-5 text-[15px] font-bold leading-relaxed text-[var(--ink)]">
              {selected.summary}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <LensPanel lens={selected.promise} />
              <LensPanel lens={selected.kids} />
              <LensPanel lens={selected.meter} />
            </div>

            <div className="mt-6 grid gap-4 border-t border-[var(--line)] pt-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--muted-ink)]">
                  Ask
                </p>
                <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--ink)]">
                  {selected.ask}
                </p>
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--muted-ink)]">
                  Who can still answer
                </p>
                <p className="mt-2 text-[15px] font-extrabold text-[var(--ink)]">
                  {selected.who}
                </p>
                <p className="mt-1 text-sm font-bold leading-relaxed text-[var(--muted-ink)]">
                  {selected.whoDetail}
                </p>
                <p className="mt-3 text-sm font-bold text-[var(--muted-ink)]">
                  <span className="text-[var(--ink)]">Window:</span> {selected.window}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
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

            <div className="mt-6 border-t border-[var(--line)] pt-5">
              <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--muted-ink)]">
                Sources · computed from
              </p>
              <p className="mt-2 text-xs font-bold text-[var(--muted-ink)]">
                {selected.computedFrom.join(" · ")}
              </p>
              <ul className="mt-3 space-y-2">
                {selected.sources.map((source) => (
                  <li
                    key={`${source.label}-${source.detail}`}
                    className="text-sm font-bold leading-relaxed text-[var(--muted-ink)]"
                  >
                    <span className="text-[var(--ink)]">{source.label}.</span>{" "}
                    {source.detail}
                    {source.href ? (
                      <>
                        {" "}
                        <a
                          href={source.href}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-[rgba(44,36,28,0.3)] underline-offset-2 hover:decoration-[var(--ink)]"
                        >
                          Open
                        </a>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-8 border-t border-[var(--line)] pt-4 text-center text-lg font-extrabold text-[var(--ink)]">
              {product.close}
            </p>
          </section>
        ) : null}
      </main>
    </div>
  );
}

function ShellNav({ current }: { current: "map" | "desk" | "integrity" }) {
  return (
    <nav className="k12-top-nav" aria-label="K12-Connect">
      <a className="k12-nav-brand" href="/prototype/index.html">
        K12-Connect
      </a>
      <div className="k12-nav-links">
        <a
          href="/prototype/index.html"
          aria-current={current === "map" ? "page" : undefined}
        >
          Map
        </a>
        <a href="/desk" aria-current={current === "desk" ? "page" : undefined}>
          Capital desk
        </a>
        <a
          href="/prototype/integrity.html"
          aria-current={current === "integrity" ? "page" : undefined}
        >
          Data integrity
        </a>
      </div>
    </nav>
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
    <div className="rounded-[28px] bg-white/75 px-4 py-3 shadow-[0_8px_20px_rgba(90,48,16,0.08)]">
      <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-[var(--muted-ink)]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-extrabold tracking-[-0.02em] text-[var(--ink)]">
        {value}
      </p>
      <p className="mt-1 text-sm font-bold leading-snug text-[var(--muted-ink)]">
        {detail}
      </p>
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
    <div className="k12-card p-4">
      <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--muted-ink)]">
        {title}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Chip({
  children,
  soft,
  accent,
}: {
  children: React.ReactNode;
  soft?: boolean;
  accent?: boolean;
}) {
  const tone = accent
    ? "bg-[#1f4d45] text-[#f3faf7]"
    : soft
      ? "bg-[rgba(44,36,28,0.08)] text-[var(--ink)]"
      : "bg-[#ff9a62]/25 text-[#7a2a12]";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-extrabold ${tone}`}
    >
      {children}
    </span>
  );
}

function MiniLens({ state, label }: { state: LensState; label: string }) {
  const color =
    state === "gap"
      ? "bg-[#ffe8e0] text-[#7a2a12]"
      : state === "check"
        ? "bg-[#fff0d4] text-[#7a4a10]"
        : "bg-[#e5f5ec] text-[#1f4d45]";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-extrabold ${color}`}
      title={`${label}: ${lensWord(state)}`}
    >
      {label}: {lensWord(state)}
    </span>
  );
}

function LensPanel({ lens }: { lens: Lens }) {
  const tone =
    lens.state === "gap"
      ? "border-[#f0c4b4] bg-[#fff5f1]"
      : lens.state === "check"
        ? "border-[#f0d9a8] bg-[#fffaf0]"
        : "border-[#c5e6d4] bg-[#f3fbf6]";
  return (
    <div className={`rounded-[28px] border p-3 ${tone}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-lg font-extrabold tracking-[-0.02em]">{lens.title}</p>
        <span className="text-[10px] font-extrabold uppercase tracking-[0.1em]">
          {lensWord(lens.state)}
        </span>
      </div>
      <p className="mt-2 text-sm font-bold leading-relaxed opacity-95">{lens.body}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[28px] bg-[#f3ebe4] px-3 py-2">
      <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted-ink)]">
        {label}
      </p>
      <p className="mt-1 text-sm font-extrabold tabular-nums text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}
