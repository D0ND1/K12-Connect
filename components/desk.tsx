"use client";

import { useMemo, useRef, useState } from "react";
import {
  cases,
  money,
  STATUS_LABEL,
  studentsLabel,
  builtOn,
  closingLine,
  type QueueStatus,
  type SchoolCase,
  type LockState,
} from "@/lib/cases";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type FilterId = "live" | "settled" | "simulated";
type SortId = "urgency" | "students" | "income" | "dollars";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "live", label: "Live questions" },
  { id: "settled", label: "Already settled" },
  { id: "simulated", label: "Planted trap" },
];

const SORTS: { id: SortId; label: string }[] = [
  { id: "urgency", label: "By urgency" },
  { id: "students", label: "By students" },
  { id: "income", label: "By low-income %" },
  { id: "dollars", label: "By named $" },
];

function passes(item: SchoolCase, filter: FilterId) {
  if (filter === "live") {
    return item.status === "unnamed" || item.status === "confirm" || item.status === "transition";
  }
  if (filter === "settled") return item.status === "closed";
  return item.status === "simulated";
}

function sortCases(list: SchoolCase[], sort: SortId) {
  const next = [...list];
  next.sort((a, b) => {
    if (sort === "urgency") {
      if (Boolean(a.pin) !== Boolean(b.pin)) return a.pin ? -1 : 1;
      return a.urgency - b.urgency;
    }
    if (sort === "students") return b.students - a.students;
    if (sort === "income") return (b.lowIncomePct ?? -1) - (a.lowIncomePct ?? -1);
    return b.fileDollars - a.fileDollars;
  });
  return next;
}

function statusTone(status: QueueStatus) {
  if (status === "unnamed") return "bg-[#8c3b24] text-[#f8f1e8]";
  if (status === "confirm") return "bg-[#8a5a12] text-[#fbf6ea]";
  if (status === "transition") return "bg-[#1f4d45] text-[#f3faf7]";
  if (status === "closed") return "bg-[#3e4f2a] text-[#f4f8ef]";
  return "bg-[#3f3a36] text-[#f6f1ea]";
}

function lockTone(state: LockState) {
  if (state === "open") return "border-[#8c3b24]/40 bg-[#f8efe8]";
  if (state === "watch") return "border-[#8a5a12]/35 bg-[#fbf6ea]";
  return "border-[#3e4f2a]/30 bg-[#f3f6ee]";
}

function lockWord(state: LockState) {
  if (state === "open") return "Gap";
  if (state === "watch") return "Check";
  return "Holds";
}

function briefFor(item: SchoolCase) {
  return [
    "NAMED — case memo",
    `Checked: ${builtOn}`,
    "",
    item.title,
    `Status: ${STATUS_LABEL[item.status]}`,
    "",
    "QUESTION",
    item.ask,
    "",
    "TO",
    item.desk.who,
    item.desk.seat,
    item.desk.does,
    "",
    "NUMBERS",
    `Students: ${studentsLabel(item.students)} (${item.studentLabel})`,
    item.lowIncomePct != null ? `Low-income share: ${item.lowIncomePct}%` : null,
    `Event map: ${money(item.fileDollars)}`,
    item.planDollars != null ? `Adopted plan: ${money(item.planDollars)}` : null,
    item.spentLabel,
    `Window: ${item.window}`,
    "",
    "RANKER TRAP",
    `Ranker sees: ${item.trap.rankerSees}`,
    `NAMED sees: ${item.trap.namedSees}`,
    "",
    "EVIDENCE",
    `Ledger — ${item.locks.ledger.body}`,
    "",
    `Kids — ${item.locks.kids.body}`,
    "",
    `Meter — ${item.locks.meter.body}`,
    "",
    `Who — ${item.locks.who.body}`,
    "",
    "SOURCES",
    ...item.sources.map((source) =>
      source.href
        ? `- ${source.label}: ${source.detail} (${source.href})`
        : `- ${source.label}: ${source.detail}`
    ),
    "",
    closingLine,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function Desk() {
  const [filter, setFilter] = useState<FilterId>("live");
  const [sort, setSort] = useState<SortId>("urgency");
  const [selectedId, setSelectedId] = useState("the-line");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const detailRef = useRef<HTMLElement | null>(null);

  const visible = useMemo(
    () => sortCases(cases.filter((item) => passes(item, filter)), sort),
    [filter, sort]
  );

  const selected =
    visible.find((item) => item.id === selectedId) ?? visible[0] ?? cases[0];

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(briefFor(selected));
      setCopyError("");
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
      setCopyError("Clipboard blocked here. Select the ask text instead.");
    }
  }

  return (
    <div className="min-h-full bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-muted-foreground">
              BPS capital · {builtOn} · not a ranker
            </p>
            <h1 className="mt-2 text-4xl leading-[0.95] font-medium sm:text-5xl">NAMED</h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-foreground/80 sm:text-lg">
              {closingLine} Each case lines up plan, students, and funding path —
              then names who can still answer.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border sm:min-w-[340px]">
            <Stat value="$664.65M" label="Unnamed FY28–31 line" />
            <Stat value="44,416" label="Students, 2026" />
            <Stat value={String(visible.length)} label="Cases in this view" />
          </div>
        </div>
      </header>

      <section className="border-b border-border bg-card/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-2 overflow-x-auto">
            {FILTERS.map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={filter === item.id ? "default" : "outline"}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 overflow-x-auto">
              {SORTS.map((item) => (
                <Button
                  key={item.id}
                  size="sm"
                  variant={sort === item.id ? "secondary" : "ghost"}
                  onClick={() => setSort(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
            <PowerMap />
          </div>
        </div>
        {sort === "dollars" && (
          <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-muted-foreground sm:px-6">
            Named-$ order is the ranking other teams will ship. The $664.65M
            line sinks because the event map never attached a building.
          </p>
        )}
        {sort === "students" && (
          <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-muted-foreground sm:px-6">
            Same cases, ordered by students still enrolled. A broken system in a
            school of 1,000 is not the same decision as one in a school of 80.
          </p>
        )}
      </section>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          {visible.length === 0 && (
            <p className="rounded-lg border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">
              Nothing in this view.
            </p>
          )}
          {visible.map((item) => {
            const active = item.id === selected?.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  window.requestAnimationFrame(() => {
                    detailRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  });
                }}
                className={`rounded-lg border px-3 py-3 text-left transition-colors ${
                  active
                    ? "border-foreground/30 bg-card shadow-sm"
                    : "border-border bg-card/40 hover:bg-card"
                }`}
              >
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] tracking-wide uppercase ${statusTone(item.status)}`}
                >
                  {STATUS_LABEL[item.status]}
                </span>
                <p className="mt-2 font-heading text-base leading-snug">{item.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {studentsLabel(item.students)} students · map {money(item.fileDollars)}
                </p>
              </button>
            );
          })}
        </div>

        <article
          ref={detailRef}
          className="min-w-0 scroll-mt-4 rounded-xl border border-border bg-card"
        >
          <div className="border-b border-border px-4 py-5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded px-2 py-0.5 text-[11px] tracking-wide uppercase ${statusTone(selected.status)}`}
              >
                {STATUS_LABEL[selected.status]}
              </span>
              <span className="text-xs text-muted-foreground">{selected.kicker}</span>
            </div>
            <h2 className="mt-3 text-3xl leading-tight font-medium">{selected.title}</h2>
            <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-foreground/85">
              {selected.summary}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-3">
                <p className="text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
                  What a ranker sees
                </p>
                <p className="mt-1 text-sm leading-relaxed">{selected.trap.rankerSees}</p>
              </div>
              <div className="rounded-lg border border-foreground/20 bg-background px-3 py-3">
                <p className="text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
                  What NAMED surfaces
                </p>
                <p className="mt-1 text-sm leading-relaxed">{selected.trap.namedSees}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-px border-b border-border bg-border sm:grid-cols-4">
            <Fact
              label={selected.studentLabel}
              value={studentsLabel(selected.students)}
              note={
                selected.lowIncomePct != null
                  ? `${selected.lowIncomePct}% low income`
                  : "Shares differ by school"
              }
            />
            <Fact
              label="Event map"
              value={money(selected.fileDollars)}
              note={
                selected.planDollars != null
                  ? `Adopted plan ${money(selected.planDollars)}`
                  : "No second published total"
              }
            />
            <Fact
              label="Spend"
              value={selected.spentLabel.startsWith("$0") ? "$0" : "See note"}
              note={selected.spentLabel}
            />
            <Fact label="Window" value="Timing" note={selected.window} />
          </div>

          <div className="grid gap-3 px-4 py-5 sm:grid-cols-2 sm:px-6">
            <LockCard lock={selected.locks.ledger} index="01" />
            <LockCard lock={selected.locks.kids} index="02" />
            <LockCard lock={selected.locks.meter} index="03" />
            <LockCard lock={selected.locks.who} index="04" />
          </div>

          <div className="mx-4 mb-5 rounded-lg border border-foreground/15 bg-background px-4 py-4 sm:mx-6">
            <p className="text-xs tracking-[0.16em] uppercase text-muted-foreground">
              The question
            </p>
            <p className="mt-2 font-heading text-xl leading-snug">{selected.ask}</p>
            <div className="mt-4 border-t border-border pt-3">
              <p className="text-xs tracking-[0.14em] uppercase text-muted-foreground">
                Who can answer
              </p>
              <p className="mt-1 text-sm leading-relaxed">
                <span className="font-semibold">{selected.desk.who}.</span>{" "}
                {selected.desk.seat} {selected.desk.does}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={copyBrief}>
                {copied ? "Memo copied" : "Copy memo"}
              </Button>
              {copyError && (
                <span className="text-sm text-destructive">{copyError}</span>
              )}
            </div>
          </div>

          <div className="border-t border-border px-4 py-4 sm:px-6">
            <p className="text-xs tracking-[0.16em] uppercase text-muted-foreground">
              Sources
            </p>
            <ul className="mt-2 space-y-2">
              {selected.sources.map((source) => (
                <li key={source.label} className="text-sm leading-relaxed">
                  {source.href ? (
                    <a
                      href={source.href}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
                    >
                      {source.label}
                    </a>
                  ) : (
                    <span className="font-medium">{source.label}</span>
                  )}
                  <span className="text-muted-foreground"> — {source.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </main>

      <footer className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-5 font-heading text-lg leading-snug text-foreground/85 sm:px-6 sm:text-xl">
          {closingLine}
        </p>
      </footer>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-card px-3 py-3">
      <p className="font-heading text-lg leading-none sm:text-xl">{value}</p>
      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{label}</p>
    </div>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <p className="text-[11px] tracking-wide uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-lg leading-tight">{value}</p>
      <p className="mt-1 text-xs leading-snug text-muted-foreground">{note}</p>
    </div>
  );
}

function LockCard({
  lock,
  index,
}: {
  lock: { state: LockState; title: string; body: string };
  index: string;
}) {
  return (
    <section className={`rounded-lg border px-3 py-3 ${lockTone(lock.state)}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-base">
          <span className="mr-2 text-xs text-muted-foreground">{index}</span>
          {lock.title}
        </h3>
        <Badge variant="outline">{lockWord(lock.state)}</Badge>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-foreground/85">{lock.body}</p>
    </section>
  );
}

function PowerMap() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        Who decides
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Who can still move the money</DialogTitle>
          <DialogDescription>
            As of December 5, 2026. “The district” is not an inbox.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-[60vh] space-y-3 overflow-auto pr-1 text-sm leading-relaxed">
          <Seat
            who="Mayor Michelle Wu"
            body="Files the capital plan and borrowing. Decides how the $664.65M unnamed line is split until a later plan or loan order names schools."
          />
          <Seat
            who="Mary Skipper"
            body="Recommends closures, mergers, SOIs. Does not appropriate capital."
          />
          <Seat
            who="School Committee · Chair Jeri Robinson"
            body="Votes closures and SOIs. Cannot appropriate capital. Robinson and Quoc Tran leave January 2027."
          />
          <Seat
            who="City Council · Ways & Means (Ben Weber)"
            body="Votes loan orders. Can cut or reject. Cannot add a school the mayor did not file."
          />
          <Seat
            who="Delavern Stanislaus"
            body="Chief of Capital Planning. Wrote the Mel King SOI memo."
          />
          <Seat
            who="Public Facilities"
            body="Spends the appropriation. Answers invoice and scope questions."
          />
          <Seat
            who="MSBA"
            body="Invites Core projects (usually December) and co-funds Accelerated Repair: roofs, windows/doors, heat pumps."
          />
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function Seat({ who, body }: { who: string; body: string }) {
  return (
    <li>
      <p className="font-medium">{who}</p>
      <p className="text-muted-foreground">{body}</p>
    </li>
  );
}
