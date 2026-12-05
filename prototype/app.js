// Sample data. Lantern Grove School is an invented K-12 campus.
const school = {
  district: "Newton Public Schools",
  name: "Lantern Grove School",
  grades: "Grades K–12",
  label: "Doing great",
  score: 4,
  outOf: 5,
  emoji: "😄",
  note: "Sample repair data. Lantern Grove School is an invented K–12 campus in Newton Public Schools.",
};

const projects = [
  {
    name: "Upper school roof replacement",
    percent: 68,
    contractor: "Hemlock Roofing Co.",
    boardMember: "Alicia Nguyen",
    emoji: "🏠",
    color: "#ef6a32",
    tint: "#ffe1d2",
  },
  {
    name: "Campus HVAC upgrade",
    percent: 42,
    contractor: "Bay State Climate Systems",
    boardMember: "David Okonkwo",
    emoji: "🌬️",
    color: "#3b82f6",
    tint: "#dceaff",
  },
  {
    name: "Lower school playground",
    percent: 84,
    contractor: "Playwell New England",
    boardMember: "Priya Shah",
    emoji: "🛝",
    color: "#12a36a",
    tint: "#d8f8e8",
  },
  {
    name: "Gym floor refinishing",
    percent: 27,
    contractor: "Court & Grain Athletics",
    boardMember: "Jonah Ellis",
    emoji: "🏀",
    color: "#f43f7a",
    tint: "#ffe0ea",
  },
  {
    name: "Science lab renovation",
    percent: 51,
    contractor: "LabLine Fit-Out",
    boardMember: "Marisol Vega",
    emoji: "🔬",
    color: "#7c5cfc",
    tint: "#e6e0ff",
  },
];

function clampPercent(value) {
  const rounded = Math.round(Number(value));
  if (Number.isNaN(rounded)) return 0;
  return Math.min(100, Math.max(0, rounded));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function renderHero(data) {
  const hero = document.getElementById("hero");
  const score = Math.min(data.outOf, Math.max(0, Math.round(data.score)));
  const copy = element("div", "hero-copy");

  copy.append(
    element("p", "eyebrow", data.district),
    element("h1", "school-name", data.name),
    element("p", "grades", data.grades),
  );

  const emoji = element("p", "hero-emoji", data.emoji);
  emoji.setAttribute("aria-hidden", "true");

  const status = element("p", "status", data.label);
  const rating = element("p", "rating");
  rating.setAttribute(
    "aria-label",
    data.label + ". " + score + " out of " + data.outOf + ".",
  );

  const stars = element("span", "stars");
  stars.setAttribute("aria-hidden", "true");
  stars.append(
    element("span", "stars-on", "★".repeat(score)),
    element("span", "stars-off", "☆".repeat(data.outOf - score)),
  );

  rating.append(stars, element("span", "score", score + " out of " + data.outOf));
  copy.append(status, rating);
  hero.replaceChildren(emoji, copy);
  document.title = data.name + " · School health";
}

function metaItem(label, value) {
  const wrap = element("div");
  wrap.append(element("dt", null, label), element("dd", null, value));
  return wrap;
}

function renderProjects(items) {
  const list = document.getElementById("project-list");
  const cards = items.slice(0, 5).map(function (project) {
    const percent = clampPercent(project.percent);
    const card = element("article", "card");

    const head = element("div", "card-head");
    const icon = element("span", "icon", project.emoji);
    icon.style.background = project.tint;
    icon.setAttribute("aria-hidden", "true");
    head.append(icon, element("h3", null, project.name));

    const row = element("div", "progress-row");
    const track = element("div", "track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(percent));
    track.setAttribute("aria-label", project.name + ", " + percent + " percent complete");

    const fill = element("div", "fill");
    fill.style.width = percent + "%";
    fill.style.background = project.color;
    track.append(fill);

    row.append(track, element("span", "pct", percent + "%"));

    const meta = element("dl", "meta");
    meta.append(
      metaItem("Contractor", project.contractor),
      metaItem("Board member", project.boardMember),
    );

    card.append(head, row, meta);
    return card;
  });

  list.replaceChildren.apply(list, cards);
}

function renderNote(text) {
  document.getElementById("note").textContent = text;
}

const SURPLUS_AMOUNT = 120000;
const VOTE_KEY = "lantern-grove-surplus-vote";

const voterRoles = [
  { id: "student", label: "Student" },
  { id: "parent", label: "Parent" },
  { id: "staff", label: "Staff" },
];

const surplusChoices = [
  {
    id: "shade",
    name: "Playground shade sails",
    cost: 28000,
    emoji: "⛱️",
    color: "#12a36a",
    tint: "#d8f8e8",
    votes: { student: 24, parent: 11, staff: 3 },
  },
  {
    id: "nook",
    name: "Library reading nook",
    cost: 18500,
    emoji: "📚",
    color: "#7c5cfc",
    tint: "#e6e0ff",
    votes: { student: 16, parent: 19, staff: 7 },
  },
  {
    id: "sound",
    name: "Cafeteria quiet panels",
    cost: 42000,
    emoji: "🍽️",
    color: "#ef6a32",
    tint: "#ffe1d2",
    votes: { student: 8, parent: 21, staff: 14 },
  },
  {
    id: "lights",
    name: "Walkway lights and bike racks",
    cost: 15000,
    emoji: "🚲",
    color: "#3b82f6",
    tint: "#dceaff",
    votes: { student: 13, parent: 9, staff: 6 },
  },
  {
    id: "kits",
    name: "Science starter kits",
    cost: 22400,
    emoji: "🔬",
    color: "#f43f7a",
    tint: "#ffe0ea",
    votes: { student: 18, parent: 14, staff: 10 },
  },
];

let ballot = loadBallot();
let voteMessage = "";
let voteAlert = false;

function money(value) {
  return "$" + Number(value).toLocaleString("en-US");
}

function loadBallot() {
  try {
    const raw = localStorage.getItem(VOTE_KEY);
    if (!raw) return { role: null, choice: null };
    const data = JSON.parse(raw);
    const role = voterRoles.some(function (item) {
      return item.id === data.role;
    })
      ? data.role
      : null;
    const choice =
      role &&
      surplusChoices.some(function (item) {
        return item.id === data.choice;
      })
        ? data.choice
        : null;
    return { role: role, choice: choice };
  } catch (error) {
    return { role: null, choice: null };
  }
}

function saveBallot() {
  try {
    localStorage.setItem(VOTE_KEY, JSON.stringify(ballot));
  } catch (error) {
    voteMessage = "This browser could not save the sample vote.";
    voteAlert = true;
  }
}

function choiceRows() {
  return surplusChoices.map(function (choice) {
    const counts = {
      student: choice.votes.student,
      parent: choice.votes.parent,
      staff: choice.votes.staff,
    };
    if (ballot.choice === choice.id && ballot.role) counts[ballot.role] += 1;
    const total = counts.student + counts.parent + counts.staff;
    return { choice: choice, counts: counts, total: total };
  });
}

function votePercents(rows) {
  const grand = rows.reduce(function (sum, row) {
    return sum + row.total;
  }, 0);
  if (grand === 0) {
    return rows.map(function () {
      return 0;
    });
  }
  const raw = rows.map(function (row) {
    return (row.total / grand) * 100;
  });
  const floors = raw.map(function (value) {
    return Math.floor(value);
  });
  let left =
    100 -
    floors.reduce(function (sum, value) {
      return sum + value;
    }, 0);
  const order = raw
    .map(function (value, index) {
      return { index: index, frac: value - floors[index] };
    })
    .sort(function (a, b) {
      return b.frac - a.frac;
    });
  for (let index = 0; index < left; index += 1) floors[order[index].index] += 1;
  return floors;
}

function roleTotals(rows) {
  const totals = { student: 0, parent: 0, staff: 0 };
  rows.forEach(function (row) {
    totals.student += row.counts.student;
    totals.parent += row.counts.parent;
    totals.staff += row.counts.staff;
  });
  return totals;
}

function defaultVoteMessage() {
  if (!ballot.role) return "Choose who's voting, then tap a project.";
  if (!ballot.choice) return "Tap a project to cast your sample vote.";
  return "Your sample vote is saved in this browser.";
}

function renderBudget() {
  const card = element("div", "budget");
  card.append(
    element("p", "budget-pill", "Prototype sample"),
    element("p", "budget-amount", money(SURPLUS_AMOUNT)),
    element(
      "p",
      "budget-caption",
      "Sample surplus for repair priorities. Not a real election.",
    ),
  );
  return card;
}

function renderRolePicker() {
  const card = element("div", "voter-card");
  const label = element("p", "voter-label", "Who's voting?");
  label.id = "voter-label";
  const group = element("div", "voter-roles");
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-labelledby", "voter-label");

  voterRoles.forEach(function (role) {
    const wrap = element("label", "voter-role");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "voter-role";
    input.value = role.id;
    input.checked = ballot.role === role.id;
    input.setAttribute("data-focus-id", "role-" + role.id);
    input.addEventListener("change", function () {
      ballot.role = role.id;
      voteAlert = false;
      voteMessage = "";
      saveBallot();
      renderSurplus();
    });
    wrap.append(input, element("span", null, role.label));
    group.append(wrap);
  });

  const equal = element(
    "p",
    "voter-equal",
    "Every vote counts as one. Role only labels the breakdown.",
  );
  card.append(label, group, equal);
  return card;
}

function renderChoice(row, percent) {
  const button = element("button", "choice");
  button.type = "button";
  button.style.setProperty("--choice", row.choice.color);
  button.setAttribute("data-focus-id", "choice-" + row.choice.id);
  const mine = ballot.choice === row.choice.id;
  button.setAttribute("aria-pressed", mine ? "true" : "false");
  if (mine) button.classList.add("is-mine");

  const head = element("div", "card-head");
  const icon = element("span", "icon", row.choice.emoji);
  icon.style.background = row.choice.tint;
  icon.setAttribute("aria-hidden", "true");
  const copy = element("div", "choice-copy");
  copy.append(
    element("h3", null, row.choice.name),
    element("p", "choice-cost", "Estimated " + money(row.choice.cost)),
  );
  head.append(icon, copy);

  const progress = element("div", "progress-row");
  const track = element("div", "track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-valuenow", String(percent));
  track.setAttribute(
    "aria-label",
    row.choice.name + ", " + row.total + " votes, " + percent + " percent",
  );
  const fill = element("div", "fill");
  fill.style.width = percent + "%";
  fill.style.background = row.choice.color;
  track.append(fill);
  progress.append(track, element("span", "pct vote-count", row.total + " votes"));

  const byRole = element("p", "by-role");
  byRole.setAttribute("aria-label", "Role breakdown, informational only");
  voterRoles.forEach(function (role) {
    const yours = mine && ballot.role === role.id;
    const chip = element(
      "span",
      yours ? "is-you" : null,
      role.label + " " + row.counts[role.id],
    );
    byRole.append(chip);
  });

  const share = element(
    "p",
    "choice-share",
    (mine ? "Your vote · " : "") + percent + "% of votes",
  );

  button.append(head, progress, byRole, share);
  button.addEventListener("click", function () {
    if (!ballot.role) {
      voteMessage = "Pick Student, Parent, or Staff first.";
      voteAlert = true;
      renderSurplus();
      const firstRole = document.querySelector(".voter-role input");
      if (firstRole) firstRole.focus();
      return;
    }
    ballot.choice = row.choice.id;
    voteMessage = "";
    voteAlert = false;
    saveBallot();
    renderSurplus();
  });
  return button;
}

function renderSummary(rows) {
  const totals = roleTotals(rows);
  const summary = element("div", "vote-summary");
  summary.setAttribute(
    "aria-label",
    "Votes by role, informational only. Every vote counts equally.",
  );
  voterRoles.forEach(function (role) {
    const cell = element("div", ballot.role === role.id ? "is-you" : null);
    cell.append(
      element("span", null, role.label),
      element("strong", null, String(totals[role.id])),
    );
    summary.append(cell);
  });
  return summary;
}

function renderSurplus() {
  const root = document.getElementById("surplus-root");
  const focusId = document.activeElement && document.activeElement.getAttribute("data-focus-id");
  const rows = choiceRows();
  const percents = votePercents(rows);
  const top = element("div", "surplus-top");
  top.append(renderBudget(), renderRolePicker());

  const list = element("div", "surplus-options");
  rows.forEach(function (row, index) {
    list.append(renderChoice(row, percents[index]));
  });

  const summaryLabel = element("p", "voter-label", "Votes by role");
  summaryLabel.style.margin = "16px 8px 0";
  const summaryNote = element(
    "p",
    "voter-equal",
    "Informational only. It does not change the bars.",
  );
  summaryNote.style.margin = "4px 8px 10px";

  const foot = element("div", "vote-foot");
  const hint = element(
    "p",
    voteAlert ? "vote-hint is-alert" : "vote-hint",
    voteMessage || defaultVoteMessage(),
  );
  hint.setAttribute("aria-live", "polite");
  foot.append(hint);
  if (ballot.choice) {
    const clear = element("button", "text-button", "Clear my vote");
    clear.type = "button";
    clear.setAttribute("data-focus-id", "clear-vote");
    clear.addEventListener("click", function () {
      ballot.choice = null;
      voteMessage = "";
      voteAlert = false;
      saveBallot();
      renderSurplus();
    });
    foot.append(clear);
  }
  const sample = element(
    "p",
    "note",
    "Prototype sample. Each ballot counts once, including the made-up ones and the vote saved on this device.",
  );

  root.replaceChildren(
    top,
    list,
    summaryLabel,
    summaryNote,
    renderSummary(rows),
    foot,
    sample,
  );

  if (focusId) {
    const next = root.querySelector('[data-focus-id="' + focusId + '"]');
    if (next) next.focus();
  }
}

renderHero(school);
renderProjects(projects);
renderNote(school.note);
renderSurplus();
