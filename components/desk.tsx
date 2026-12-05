"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  cases,
  money,
  STATUS_LABEL,
  studentsLabel,
  builtOn,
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type FilterId = "open" | "real" | "closed" | "simulated";
type SortId = "urgency" | "students" | "income" | "dollars";
type Decision = "send" | "holds" | "back";

type AuditEntry = {
  id: string;
  caseId: string;
  title: string;
  reviewer: string;
  decision: Decision;
  reason: string;
  at: string;
};

const STORAGE_KEY = "named-audit-v1";
const AUDIT_EVENT = "named-audit";
const EMPTY_LOG: AuditEntry[] = [];
let cachedRaw: string | null = null;
let cachedLog: AuditEntry[] = EMPTY_LOG;

function readLog(): AuditEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedLog;
    cachedRaw = raw;
    cachedLog = raw ? (JSON.parse(raw) as AuditEntry[]) : EMPTY_LOG;
    return cachedLog;
  } catch {
    return EMPTY_LOG;
  }
}

function subscribeLog(onStoreChange: () => void) {
  window.addEventListener(AUDIT_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(AUDIT_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

const DECISION_LABEL: Record<Decision, string> = {
  send: "Send the ask",
  holds: "Record holds",
  back: "Send back",
};

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "open", label: "Open queue" },
  { id: "real", label: "All real records" },
  { id: "closed", label: "Closed correctly" },
  { id: "simulated", label: "Simulated" },
];

const SORTS: { id: SortId; label: string }[] = [
  { id: "urgency", label: "By decision" },
  { id: "students", label: "By students" },
  { id: "income", label: "By low-income share" },
  { id: "dollars", label: "By named dollars" },
];

function passes(item: SchoolCase, filter: FilterId) {
  if (filter === "open") {
    return item.status === "unnamed" || item.status === "confirm" || item.status === "transition";
  }
  if (filter === "real") return item.status !== "simulated";
  if (filter === "closed") return item.status === "closed";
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
  if (state === "open") return "Open";
  if (state === "watch") return "Watch";
  return "Holds";
}

function briefFor(item: SchoolCase) {
  return [
    item.title,
    item.ask,
    "",
    `Students: ${studentsLabel(item.students)} (${item.studentLabel}).`,
    `On the event map: ${money(item.fileDollars)}. ${item.spentLabel}.`,
    item.planDollars != null ? `On the adopted plan: ${money(item.planDollars)}.` : "",
    `Window: ${item.window}`,
    "",
    `To: ${item.desk.who}`,
    item.desk.seat,
    "",
    "Ledger. " + item.locks.ledger.body,
    "",
    "Kids. " + item.locks.kids.body,
    "",
    "Meter. " + item.locks.meter.body,
    "",
    "Desk. " + item.locks.sign.body,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

export function Desk() {
  const [filter, setFilter] = useState<FilterId>("open");
  const [sort, setSort] = useState<SortId>("urgency");
  const [selectedId, setSelectedId] = useState("the-line");
  const log = useSyncExternalStore(subscribeLog, readLog, () => EMPTY_LOG);
  const [reviewer, setReviewer] = useState("");
  const [reason, setReason] = useState("");
  const [decision, setDecision] = useState<Decision>("send");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const detailRef = useRef<HTMLElement | null>(null);

  const visible = useMemo(
    () => sortCases(cases.filter((item) => passes(item, filter)), sort),
    [filter, sort]
  );

  const selected =
    visible.find((item) => item.id === selectedId) ?? visible[0] ?? cases[0];

  const standing = log.find((entry) => entry.caseId === selected.id);

  function commit() {
    const name = reviewer.trim();
    const why = reason.trim();
    if (!name || !why) {
      setError("A name and a reason both have to be on the card before it is logged.");
      return;
    }
    const entry: AuditEntry = {
      id: `${Date.now()}`,
      caseId: selected.id,
      title: selected.title,
      reviewer: name,
      decision,
      reason: why,
      at: new Date().toISOString(),
    };
    const next = [entry, ...readLog()];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(AUDIT_EVENT));
    setReason("");
    setError("");
    setShowLog(true);
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(briefFor(selected));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
      setError("Clipboard is blocked in this browser. The brief is the text on the card.");
    }
  }

  return (
    <div className="min-h-full bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-muted-foreground">
              BPS capital desk · checked {builtOn} · not a ranker
            </p>
            <h1 className="mt-2 text-4xl leading-[0.95] font-medium sm:text-5xl">NAMED</h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-foreground/80 sm:text-lg">
              Which school is this money for? A card leaves only when ledger, kids,
              and meter hold — and only to the person who can still sign. Simulated
              findings stay behind a filter.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border sm:min-w-[340px]">
            <Stat value="$664.65M" label="Unnamed line, FY28–31" />
            <Stat value="44,416" label="Students, 2026" />
            <Stat value={String(log.length)} label="Signatures in the log" />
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
            <HowItFits />
            <WhoSigns />
          </div>
        </div>
        {sort === "dollars" && (
          <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-muted-foreground sm:px-6">
            This is the order a ranking produces: dollars written on a project line.
            The $664.65 million falls to the bottom because the event file never
            attached a building to it. Madison Park looks like the whole program.
            Mel King looks like a rounding error.
          </p>
        )}
        {sort === "students" && (
          <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-muted-foreground sm:px-6">
            Same cards, ordered by students still enrolled. A broken system in a
            school of 1,000 and the same system in a school of 80 are different
            decisions. The closure card rises because 838 students have 18 months
            to move, and a renovation would fight the vote.
          </p>
        )}
      </section>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          {visible.length === 0 && (
            <p className="rounded-lg border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">
              Nothing in this view. Open queue is the live decisions. Simulated
              stays off until you ask for it.
            </p>
          )}
          {visible.map((item) => {
            const signed = log.some((entry) => entry.caseId === item.id);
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
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] tracking-wide uppercase ${statusTone(item.status)}`}>
                    {STATUS_LABEL[item.status]}
                  </span>
                  {signed && (
                    <span className="text-[10px] tracking-wide uppercase text-muted-foreground">
                      Signed
                    </span>
                  )}
                </div>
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
              <span className={`rounded px-2 py-0.5 text-[11px] tracking-wide uppercase ${statusTone(selected.status)}`}>
                {STATUS_LABEL[selected.status]}
              </span>
              <span className="text-xs text-muted-foreground">{selected.kicker}</span>
            </div>
            <h2 className="mt-3 text-3xl leading-tight font-medium">{selected.title}</h2>
            <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-foreground/85">
              {selected.summary}
            </p>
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
              label="On the event map"
              value={money(selected.fileDollars)}
              note={selected.planDollars != null ? `Adopted plan ${money(selected.planDollars)}` : "No second published total"}
            />
            <Fact label="Spend" value={selected.spentLabel.startsWith("$0") ? "$0" : "See note"} note={selected.spentLabel} />
            <Fact label="Window" value="Next" note={selected.window} />
          </div>

          <div className="grid gap-3 px-4 py-5 sm:grid-cols-2 sm:px-6">
            <LockCard lock={selected.locks.ledger} index="01" />
            <LockCard lock={selected.locks.kids} index="02" />
            <LockCard lock={selected.locks.meter} index="03" />
            <LockCard lock={selected.locks.sign} index="04" />
          </div>

          <div className="mx-4 mb-5 rounded-lg border border-foreground/15 bg-background px-4 py-4 sm:mx-6">
            <p className="text-xs tracking-[0.16em] uppercase text-muted-foreground">The ask</p>
            <p className="mt-2 font-heading text-xl leading-snug">{selected.ask}</p>
            <p className="mt-3 text-sm leading-relaxed">
              <span className="font-semibold">{selected.desk.who}.</span> {selected.desk.seat}{" "}
              {selected.desk.does}
            </p>
            <div className="mt-3">
              <Button variant="outline" size="sm" onClick={copyBrief}>
                {copied ? "Copied" : "Copy this ask"}
              </Button>
            </div>
          </div>

          {standing && (
            <div className="mx-4 mb-4 rounded-lg border border-[#3e4f2a]/30 bg-[#f3f6ee] px-4 py-3 text-sm sm:mx-6">
              <p className="text-xs tracking-[0.14em] uppercase text-[#3e4f2a]">
                Standing signature
              </p>
              <p className="mt-1">
                {standing.reviewer} · {DECISION_LABEL[standing.decision]} ·{" "}
                {formatWhen(standing.at)}
              </p>
              <p className="mt-1 text-foreground/80">{standing.reason}</p>
            </div>
          )}

          <form
            className="border-t border-border px-4 py-5 sm:px-6"
            onSubmit={(event) => {
              event.preventDefault();
              commit();
            }}
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-heading text-lg">Sign before it leaves</h3>
              <p className="text-xs text-muted-foreground">Saved in this browser</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(DECISION_LABEL) as Decision[]).map((key) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={decision === key ? "default" : "outline"}
                  onClick={() => setDecision(key)}
                >
                  {DECISION_LABEL[key]}
                </Button>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
              <label className="grid gap-1 text-sm">
                <span className="text-muted-foreground">Your name</span>
                <Input
                  value={reviewer}
                  onChange={(event) => setReviewer(event.target.value)}
                  placeholder="Name and role"
                  aria-invalid={Boolean(error && !reviewer.trim())}
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-muted-foreground">Reason</span>
                <Textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="What you checked, and what the recipient is supposed to do."
                  aria-invalid={Boolean(error && !reason.trim())}
                />
              </label>
            </div>
            {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="submit">Log the signature</Button>
              <Button type="button" variant="ghost" onClick={() => setShowLog((value) => !value)}>
                {showLog ? "Hide the log" : `Log (${log.length})`}
              </Button>
            </div>
          </form>

          {showLog && (
            <div className="border-t border-border px-4 py-4 sm:px-6">
              {log.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No signatures yet. A card with no name and no reason does not enter the log.
                </p>
              ) : (
                <ol className="space-y-3">
                  {log.map((entry) => (
                    <li key={entry.id} className="border-b border-border/70 pb-3 text-sm last:border-0">
                      <p className="text-xs text-muted-foreground">
                        {formatWhen(entry.at)} · {entry.reviewer} · {DECISION_LABEL[entry.decision]}
                      </p>
                      <p className="mt-1 font-medium">{entry.title}</p>
                      <p className="text-foreground/80">{entry.reason}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          <div className="border-t border-border px-4 py-4 sm:px-6">
            <p className="text-xs tracking-[0.16em] uppercase text-muted-foreground">Sources on this card</p>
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

function HowItFits() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        Scope
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>What ships vs what waits</DialogTitle>
          <DialogDescription>
            Promise ledger + student weight + meter rule. Not three products.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 text-sm leading-relaxed">
          <Lane
            name="Ships"
            body="Four locks on every card. Adopted plan vs event map (including the $664.65M line the map dropped). Who signs. False-alarm cards for finished schools, Adams invoices, and duplicate project rows."
          />
          <Lane
            name="Toggle"
            body="Sort by decision, students, low-income share, or named dollars. Named-dollars is the ranking other teams will ship — use it to show the trap."
          />
          <Lane
            name="Later"
            body="Full monthly utility scan. Rule now: ARP = roofs, windows/doors, heat pumps. One address can hold several gas accounts. TechBoston is the planted mistake."
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WhoSigns() {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        Who can sign
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Desks that can still act · Dec 5, 2026</DialogTitle>
          <DialogDescription>
            Address the card. “The district” is not a desk.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-[60vh] space-y-3 overflow-auto pr-1 text-sm leading-relaxed">
          <Seat
            who="Mayor Michelle Wu"
            body="Proposes the capital plan and the borrowing. The split of the $664.65 million is an administration decision until a later plan or a loan order names the schools."
          />
          <Seat
            who="Mary Skipper, superintendent"
            body="Recommends closures, mergers, and statements of interest. She does not appropriate."
          />
          <Seat
            who="Boston School Committee, chair Jeri Robinson"
            body="Votes closures, statements of interest, and the district operating budget. Cannot appropriate the capital plan. Robinson and Quoc Tran’s terms end January 2027. Also seated: Rachel Skerritt, Rafaela Polanco Garcia, Stephen Alkins, Franklin Peralta, Lydia Torres."
          />
          <Seat
            who="City Council, Ways and Means chair Ben Weber"
            body="Votes loan orders. Can reduce or reject. Cannot add a school the mayor did not file. Passed the Mel King statement of interest and the Adams and heat-pump appropriations on April 15, 2026."
          />
          <Seat
            who="Delavern Stanislaus, chief of capital planning"
            body="Writes the state filings. The Mel King memo of April 15, 2026 is his."
          />
          <Seat
            who="Public Facilities Department"
            body="Spends the appropriation. Brian McLaughlin was the project manager quoted on the MSBA reimbursement rate at the April 15 committee meeting."
          />
          <Seat
            who="Massachusetts School Building Authority"
            body="Invites a district into the Core program, usually at the December board meeting, and co-funds Accelerated Repair. Current repair scope the city is using: roofs, windows and doors, heat pumps."
          />
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function Lane({ name, body }: { name: string; body: string }) {
  return (
    <div>
      <p className="font-heading text-base">{name}</p>
      <p className="text-muted-foreground">{body}</p>
    </div>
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

function formatWhen(iso: string) {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}
