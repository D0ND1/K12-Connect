"use client";

import { useMemo, useState } from "react";
import {
  board,
  builtOn,
  cases,
  district,
  money,
  num,
  pitch,
  type LensState,
  type SchoolCase,
} from "@/lib/cases";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type FilterId = "all" | "building" | "district" | "trap";
type SortId = "pin" | "hours" | "students" | "income";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "Full brief" },
  { id: "building", label: "Buildings" },
  { id: "district", label: "District" },
  { id: "trap", label: "Trap (demo only)" },
];

const SORTS: { id: SortId; label: string }[] = [
  { id: "pin", label: "By blend" },
  { id: "hours", label: "By student-hours" },
  { id: "students", label: "By enrollment" },
  { id: "income", label: "By low-income %" },
];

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

function kindTone(kind: SchoolCase["kind"]) {
  if (kind === "trap") return "bg-[#3f3a36] text-[#f6f1ea]";
  if (kind === "district") return "bg-[#1f4d45] text-[#f3faf7]";
  return "bg-[#8c3b24] text-[#f8f1e8]";
}

function kindLabel(kind: SchoolCase["kind"]) {
  if (kind === "trap") return "Trap";
  if (kind === "district") return "District";
  return "Building";
}

function passes(item: SchoolCase, filter: FilterId) {
  if (filter === "all") return true;
  return item.kind === filter;
}

function sortCases(list: SchoolCase[], sort: SortId) {
  const next = [...list];
  next.sort((a, b) => {
    if (sort === "pin") {
      if (Boolean(a.pin) !== Boolean(b.pin)) return a.pin ? -1 : 1;
      if (a.kind !== b.kind) {
        const order = { building: 0, district: 1, trap: 2 };
        return order[a.kind] - order[b.kind];
      }
      return b.studentHours - a.studentHours;
    }
    if (sort === "hours") return b.studentHours - a.studentHours;
    if (sort === "students") return b.students - a.students;
    return (b.lowIncomePct ?? -1) - (a.lowIncomePct ?? -1);
  });
  return next;
}

function briefFor(item: SchoolCase) {
  return [
    "BRIEF — three-lens case memo",
    `Checked: ${builtOn}`,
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
    "SOURCES",
    ...item.sources.map((s) =>
      s.href ? `- ${s.label}: ${s.detail} (${s.href})` : `- ${s.label}: ${s.detail}`,
    ),
    "",
    pitch.close,
  ]
    .filter((line) => line != null)
    .join("\n");
}

export function Desk() {
  const [filter, setFilter] = useState<FilterId>("all");
  const [sort, setSort] = useState<SortId>("pin");
  const [selectedId, setSelectedId] = useState(cases[0]?.id ?? "");
  const [copied, setCopied] = useState(false);

  const visible = useMemo(
    () => sortCases(cases.filter((c) => passes(c, filter)), sort),
    [filter, sort],
  );

  const selected =
    visible.find((c) => c.id === selectedId) ?? visible[0] ?? cases[0];

  async function copyBrief() {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(briefFor(selected));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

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
                BRIEF
              </p>
              <p className="mt-3 max-w-2xl text-lg leading-snug text-[#4a3f32] sm:text-xl">
                {pitch.line}
              </p>
            </div>
            <div className="text-right text-sm text-[#5a4d3e]">
              <p className="font-medium">K12-Connect · Schools</p>
              <p className="font-mono text-xs tracking-wide">Checked {builtOn}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label="Promise"
              value={money(district.unnamed.adoptedTotal)}
              detail="unnamed facilities line still without a school"
            />
            <Stat
              label="Kids"
              value={num(district.students)}
              detail="BPS students in 2026 · weight × severity = student-hours"
            />
            <Stat
              label="Meter"
              value={`${district.medianEui}`}
              detail="median BERDO school EUI 2023 · flag, don’t invent"
            />
          </div>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)] lg:px-8 lg:py-8">
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <Button
                key={f.id}
                size="sm"
                variant={filter === f.id ? "default" : "outline"}
                onClick={() => setFilter(f.id)}
                className="rounded-md"
              >
                {f.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSort(s.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  sort === s.id
                    ? "bg-[#2a2218] text-[#f7f1e6]"
                    : "bg-[#2a2218]/6 text-[#4a3f32] hover:bg-[#2a2218]/10"
                }`}
              >
                {s.label}
              </button>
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
                          {item.pin ? (
                            <Badge className="border-0 bg-[#1f4d45] text-[#f3faf7]">
                              Blend lead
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

          <div className="rounded-lg border border-[#2a2218]/12 bg-[#fffdf8]/80 p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5a4d3e]">
              Student-hours board
            </p>
            <p className="mt-1 text-sm text-[#4a3f32]">
              Enrollment × 2016 system severity. Latin leads because the building hits thousands of kids — Mel King still pins the brief because promise + equity + calendar collide.
            </p>
            <ol className="mt-3 space-y-1.5">
              {board.slice(0, 6).map((row, i) => (
                <li
                  key={row.id}
                  className="flex items-baseline justify-between gap-3 border-b border-[#2a2218]/8 py-1.5 text-sm last:border-0"
                >
                  <span className="text-[#5a4d3e]">
                    <span className="font-mono text-xs">{i + 1}.</span> {row.name}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-[#2a2218]">
                    {num(row.studentHours)}
                  </span>
                </li>
              ))}
            </ol>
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
                  {selected.pin ? (
                    <Badge className="border-0 bg-[#1f4d45] text-[#f3faf7]">
                      Blend lead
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
                Sources
              </p>
              <ul className="mt-3 space-y-2">
                {selected.sources.map((source) => (
                  <li key={source.label} className="text-sm leading-relaxed text-[#4a3f32]">
                    <span className="font-medium text-[#1c1712]">{source.label}.</span>{" "}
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
              {pitch.close}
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

function LensPanel({
  lens,
}: {
  lens: { state: LensState; title: string; body: string };
}) {
  return (
    <div className={`rounded-lg border p-3 ${lensTone(lens.state)}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="font-[family-name:var(--font-fraunces)] text-lg">{lens.title}</p>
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
      <p className="text-[11px] uppercase tracking-[0.12em] text-[#5a4d3e]">{label}</p>
      <p className="mt-1 font-mono text-sm text-[#1c1712]">{value}</p>
    </div>
  );
}
