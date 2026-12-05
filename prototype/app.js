/* K12-Connect · Roland school-health UX, live-wired to /api/* */
function apiUrl(path) {
  const root = document.documentElement.getAttribute("data-static");
  if (!root) return path;
  if (path.indexOf("/api/buildings") === 0) return root + "data/buildings.json";
  if (path.indexOf("/api/desk") === 0) return root + "data/desk.json";
  if (path.indexOf("/api/briefs") === 0) return root + "data/briefs.json";
  if (path.indexOf("/api/fuse") === 0) {
    const q = path.split("buildingId=")[1] || "";
    const id = decodeURIComponent(q.split("&")[0]);
    return root + "data/fuse/" + id + ".json";
  }
  return path;
}

function deskHref() {
  return document.documentElement.getAttribute("data-static") ? "desk/" : "/desk";
}

const PROJECT_PALETTE = [
  { emoji: "🏠", color: "#ef6a32", tint: "#ffe1d2" },
  { emoji: "🌬️", color: "#3b82f6", tint: "#dceaff" },
  { emoji: "🛝", color: "#12a36a", tint: "#d8f8e8" },
  { emoji: "🏀", color: "#f43f7a", tint: "#ffe0ea" },
  { emoji: "🔬", color: "#7c5cfc", tint: "#e6e0ff" },
];

const CONDITION_SCORE = {
  good: 5,
  adequate: 4,
  fair: 3,
  moderate: 3,
  minor: 4,
  poor: 2,
  deficient: 1,
  replace: 1,
};

let school = {
  id: null,
  district: "Boston Public Schools",
  name: "Loading…",
  grades: "",
  label: "…",
  score: 0,
  outOf: 5,
  emoji: "⏳",
  note: "Loading live Boston school ledgers…",
};

let projects = [];
let surplusChoices = [];
let scoreFactors = [];
let SURPLUS_AMOUNT = 0;
let VOTE_KEY = "k12-connect-surplus-vote";
let liveRoster = [];
let liveDesk = null;
let schoolMap = null;
let pinLayer = null;

const STAR_COLOR = {
  5: "#12a36a",
  4: "#3b82f6",
  3: "#e2a325",
  2: "#ef6a32",
  1: "#c2410c",
};

function starColor(stars) {
  return STAR_COLOR[stars] || STAR_COLOR[3];
}

function starsFor(building) {
  const factors = buildScoreFactors(building, null);
  const hundredths = factors.reduce(function (sum, factor) {
    return sum + factor.score * factor.weightPercent;
  }, 0);
  return Math.max(1, Math.min(5, Math.round(hundredths / 100)));
}

function renderLegend() {
  const ul = document.getElementById("map-legend");
  if (!ul) return;
  const items = [
    [5, "Doing great"],
    [4, "Holding steady"],
    [3, "Needs attention"],
    [2, "Urgent gaps"],
    [1, "Critical gaps"],
  ];
  ul.replaceChildren();
  items.forEach(function (item) {
    const li = document.createElement("li");
    const sw = document.createElement("span");
    sw.className = "map-swatch";
    sw.style.background = starColor(item[0]);
    li.append(sw, document.createTextNode(item[1]));
    ul.append(li);
  });
}

function ensureMap() {
  if (schoolMap) return schoolMap;
  if (typeof L === "undefined") return null;
  const el = document.getElementById("school-map");
  if (!el) return null;
  schoolMap = L.map(el, {
    scrollWheelZoom: false,
    zoomControl: true,
  }).setView([42.33, -71.07], 12);
  const esri = {
    attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
    maxZoom: 16,
  };
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    esri
  ).addTo(schoolMap);
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    { attribution: esri.attribution, maxZoom: 16, pane: "overlayPane" }
  ).addTo(schoolMap);
  pinLayer = L.layerGroup().addTo(schoolMap);
  return schoolMap;
}

function openSchool(id, fitMap) {
  const next = liveRoster.find(function (b) {
    return b.id === id;
  });
  if (!next || !liveDesk) return;
  const select = document.getElementById("school-select");
  if (select) select.value = next.id;
  const url = new URL(window.location.href);
  url.searchParams.set("school", next.id);
  window.history.replaceState({}, "", url);
  fetch(apiUrl("/api/fuse?buildingId=" + encodeURIComponent(next.id)))
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(function (fuse) {
      renderSchool(next, fuse, liveDesk);
      renderMap(liveRoster, next.id, fitMap);
    })
    .catch(function () {
      renderSchool(next, null, liveDesk);
      renderMap(liveRoster, next.id, fitMap);
    });
}

function renderMap(buildings, selectedId, fit) {
  renderLegend();
  const map = ensureMap();
  const host = document.getElementById("school-map");
  if (!map || !pinLayer) {
    if (host && !host.textContent) {
      host.textContent = "Map could not load. The school card below still works.";
    }
    return;
  }
  pinLayer.clearLayers();
  const bounds = [];
  buildings.forEach(function (b) {
    if (b.lat == null || b.lon == null) return;
    const selected = b.id === selectedId;
    const stars = starsFor(b);
    const size = selected ? 22 : 14;
    const icon = L.divIcon({
      className: "",
      html:
        '<span class="pin' +
        (selected ? " is-selected" : "") +
        '" style="background:' +
        starColor(stars) +
        ";width:" +
        size +
        "px;height:" +
        size +
        'px"></span>',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
    const marker = L.marker([b.lat, b.lon], {
      icon: icon,
      title: b.name + " · " + healthLabel(stars),
      zIndexOffset: selected ? 500 : 0,
    });
    marker.on("click", function () {
      openSchool(b.id, false);
    });
    marker.addTo(pinLayer);
    bounds.push([b.lat, b.lon]);
  });
  if (fit !== false && bounds.length) {
    map.fitBounds(bounds, { padding: [28, 28], maxZoom: 13 });
  }
  window.setTimeout(function () {
    map.invalidateSize();
  }, 60);
}

let ballot = { role: null, choice: null };
let voteMessage = "";
let voteAlert = false;

const voterRoles = [
  { id: "student", label: "Student" },
  { id: "parent", label: "Parent" },
  { id: "staff", label: "Staff" },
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

function money(value) {
  return "$" + Number(value).toLocaleString("en-US");
}

function conditionScore(label) {
  if (!label) return 3;
  const key = String(label).toLowerCase().trim();
  return CONDITION_SCORE[key] || 3;
}

function healthLabel(stars) {
  if (stars >= 5) return "Doing great";
  if (stars === 4) return "Holding steady";
  if (stars === 3) return "Needs attention";
  if (stars === 2) return "Urgent gaps";
  return "Critical gaps";
}

function healthEmoji(stars) {
  if (stars >= 5) return "😄";
  if (stars === 4) return "🙂";
  if (stars === 3) return "😐";
  if (stars === 2) return "😟";
  return "😣";
}

function hoursLostScore(studentHours) {
  // Proxy: higher severity-weighted hours ⇒ more learning time at risk
  if (studentHours <= 400) return 5;
  if (studentHours <= 900) return 4;
  if (studentHours <= 1600) return 3;
  if (studentHours <= 3000) return 2;
  return 1;
}

function hoursLostValue(studentHours) {
  return Math.round(studentHours / 20) + " hours";
}

function affectedScore(severity, students) {
  if (severity <= 1) return 5;
  if (severity === 2) return 4;
  if (severity === 3) return 3;
  return students >= 500 ? 1 : 2;
}

function buildScoreFactors(building, fuse) {
  const air = conditionScore(building.airQuality2016);
  const hours = hoursLostScore(building.studentHours || 0);
  const plant = Math.min(
    conditionScore(building.boilers2016),
    conditionScore(building.ventilation2016),
  );
  const affected = affectedScore(building.severity || 1, building.students2026 || 0);
  const eui = building.siteEui2023;
  return [
    {
      id: "air",
      name: "Air quality (BuildBPS 2016)",
      emoji: "🍃",
      color: "#0f9f6e",
      tint: "#d8f8e8",
      weightPercent: 40,
      score: air,
      value: building.airQuality2016 || "Unknown",
      detail: "SMMA air quality label on this campus",
      rule: "Good/Adequate→5–4 · Fair/Moderate→3 · Poor→2 · Deficient→1",
    },
    {
      id: "hours",
      name: "Student-hours at risk",
      emoji: "⏱️",
      color: "#ef6a32",
      tint: "#ffe1d2",
      weightPercent: 25,
      score: hours,
      value: hoursLostValue(building.studentHours || 0),
      detail:
        (building.students2026 || 0).toLocaleString("en-US") +
        " students × severity " +
        (building.severity || 1),
      rule: "Enrollment × system severity → risk bands (lower is healthier)",
    },
    {
      id: "noise",
      name: "Plant & ventilation stress",
      emoji: "🔊",
      color: "#3b82f6",
      tint: "#dceaff",
      weightPercent: 20,
      score: plant,
      value:
        "Boilers " +
        (building.boilers2016 || "—") +
        " · Vent " +
        (building.ventilation2016 || "—"),
      detail:
        eui != null
          ? "Site EUI " + eui + (fuse ? " · fused need " + Math.round(fuse.posterior * 100) + "%" : "")
          : "No BERDO EUI on file",
      rule: "Boilers/vent Good→5 … Replace/Deficient→1",
    },
    {
      id: "students",
      name: "Students affected",
      emoji: "🎒",
      color: "#7c5cfc",
      tint: "#e6e0ff",
      weightPercent: 15,
      score: affected,
      value:
        (building.students2026 || 0).toLocaleString("en-US") +
        " enrolled" +
        (building.lowIncomePct != null ? " · " + building.lowIncomePct + "% low income" : ""),
      detail: building.neighborhood || "Boston",
      rule: "Higher severity + larger campus ⇒ lower sub-score",
    },
  ];
}

function factorHundredths(factor) {
  return factor.score * factor.weightPercent;
}

function healthSummary() {
  const hundredths = scoreFactors.reduce(function (sum, factor) {
    return sum + factorHundredths(factor);
  }, 0);
  return {
    hundredths: hundredths,
    stars: Math.round(hundredths / 100),
    outOf: 5,
  };
}

function projectsForBuilding(buildingId, desk) {
  const related = []
    .concat(desk.lanes.collapse || [], desk.lanes.grow || [])
    .filter(function (item) {
      return item.buildingId === buildingId || (item.campusIds || []).includes(buildingId);
    });

  const pool = related.length
    ? related
    : []
        .concat(desk.lanes.collapse || [], desk.lanes.grow || [])
        .slice(0, 5);

  return pool.slice(0, 5).map(function (item, index) {
    const palette = PROJECT_PALETTE[index % PROJECT_PALETTE.length];
    const from = item.moneyFrom || 0;
    const to = item.moneyTo || 0;
    let percent = 35;
    if (item.lane === "collapse" && from > 0) {
      percent = clampPercent(100 - Math.abs(item.deltaPct || 90));
    } else if (item.lane === "grow" && to > 0) {
      percent = clampPercent(Math.min(85, 20 + to / 5_000_000));
    }
    return {
      name: item.title,
      percent: percent,
      contractor: item.who || "BPS Capital / PFD",
      boardMember: item.window || "Public capital window",
      emoji: palette.emoji,
      color: palette.color,
      tint: palette.tint,
    };
  });
}

function surplusFromDebt(desk) {
  const debt = (desk.lanes.debt || []).slice(0, 5);
  const amount = desk.stats && desk.stats.unnamedTotal ? desk.stats.unnamedTotal : 664650000;
  // Display a community "surplus attention" slice of the unnamed line
  const slice = Math.round(amount * 0.00018); // ~$120k scale for the ballot UX
  const choices = debt.map(function (item, index) {
    const palette = PROJECT_PALETTE[index % PROJECT_PALETTE.length];
    const mass = item.priority ? item.priority / 200 : 0.2;
    const base = Math.max(4, Math.round(mass * 40));
    return {
      id: item.buildingId || item.id,
      name: item.title,
      cost: Math.round((item.moneyTo || slice) * 0.0002) || 18000 + index * 2500,
      emoji: palette.emoji,
      color: palette.color,
      tint: palette.tint,
      votes: {
        student: base + (index % 3),
        parent: base - 1 + ((index + 1) % 3),
        staff: Math.max(2, Math.round(base / 2)),
      },
    };
  });
  return { amount: slice, choices: choices };
}

function renderHero(data) {
  const hero = document.getElementById("hero");
  const summary = healthSummary();
  const score = Math.min(summary.outOf, Math.max(0, summary.stars));
  const heading = element("h1", "sr-only", data.name);
  const button = element("button", "hero");
  button.type = "button";
  button.id = "hero-button";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-controls", "score-dialog");
  button.setAttribute("aria-expanded", "false");

  const copy = element("div", "hero-copy");
  copy.append(
    element("p", "eyebrow", data.district),
    element("p", "school-name", data.name),
    element("p", "grades", data.grades),
  );

  const emoji = element("p", "hero-emoji", data.emoji);
  emoji.setAttribute("aria-hidden", "true");

  const status = element("p", "status", data.label);
  const rating = element("p", "rating");
  rating.setAttribute(
    "aria-label",
    data.label + ". " + score + " out of " + summary.outOf + ".",
  );

  const stars = element("span", "stars");
  stars.setAttribute("aria-hidden", "true");
  stars.append(
    element("span", "stars-on", "★".repeat(score)),
    element("span", "stars-off", "☆".repeat(summary.outOf - score)),
  );

  rating.append(stars, element("span", "score", score + " out of " + summary.outOf));
  copy.append(
    status,
    rating,
    element("p", "hero-hint", "See how this score is calculated"),
  );
  button.append(emoji, copy);
  button.addEventListener("click", openScoreDialog);
  hero.replaceChildren(heading, button);
  document.title = data.name + " · K12-Connect";
}

function metaItem(label, value) {
  const wrap = element("div");
  wrap.append(element("dt", null, label), element("dd", null, value));
  return wrap;
}

function renderProjects(items) {
  const list = document.getElementById("project-list");
  if (!items.length) {
    list.replaceChildren(
      element(
        "p",
        "note",
        "No matched capital slips for this campus yet — open the capital desk for the district queue.",
      ),
    );
    return;
  }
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
      metaItem("Owner desk", project.contractor),
      metaItem("Window", project.boardMember),
    );

    card.append(head, row, meta);
    return card;
  });

  list.replaceChildren.apply(list, cards);
}

function renderNote(text) {
  document.getElementById("note").textContent = text;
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
    element("p", "budget-pill", "Unnamed-line attention slice"),
    element("p", "budget-amount", money(SURPLUS_AMOUNT)),
    element(
      "p",
      "budget-caption",
      "Community ballot over a slice of the $664.65M unnamed facilities promise — not an appropriation.",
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
    "Live promise-debt shortlist from /api/desk. Each ballot counts once on this device; seed tallies are illustrative.",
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

function formatPoints(hundredths) {
  return (hundredths / 100).toFixed(2);
}

function starRow(score, outOf) {
  const stars = element("span", "stars");
  stars.setAttribute("aria-hidden", "true");
  stars.append(
    element("span", "stars-on", "★".repeat(score)),
    element("span", "stars-off", "☆".repeat(outOf - score)),
  );
  return stars;
}

function renderFactor(factor) {
  const card = element("article", "factor");
  const head = element("div", "card-head");
  const icon = element("span", "icon", factor.emoji);
  icon.style.background = factor.tint;
  icon.setAttribute("aria-hidden", "true");
  const copy = element("div", "choice-copy");
  copy.append(
    element("h3", null, factor.name),
    element("p", "choice-cost", factor.value + " · " + factor.detail),
  );
  const weight = element("p", "weight-pill", factor.weightPercent + "%");
  if (factor.weightPercent === 40) weight.classList.add("is-top");
  weight.setAttribute("aria-label", "Weight " + factor.weightPercent + " percent");
  head.append(icon, copy, weight);

  const percent = Math.round((factor.score / 5) * 100);
  const progress = element("div", "progress-row");
  const track = element("div", "track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-valuemin", "1");
  track.setAttribute("aria-valuemax", "5");
  track.setAttribute("aria-valuenow", String(factor.score));
  track.setAttribute(
    "aria-label",
    factor.name + " sub-score " + factor.score + " out of 5",
  );
  const fill = element("div", "fill");
  fill.style.width = percent + "%";
  fill.style.background = factor.color;
  track.append(fill);
  progress.append(track, element("span", "pct", factor.score + "/5"));

  const rule = element("p", "factor-rule", factor.rule);
  const math = element(
    "p",
    "factor-math",
    factor.score +
      " × " +
      factor.weightPercent +
      "% = " +
      formatPoints(factorHundredths(factor)),
  );

  card.append(head, progress, rule, math);
  return card;
}

function renderScoreDialog() {
  const dialog = document.getElementById("score-dialog");
  const sheet = document.getElementById("score-sheet");
  const summary = healthSummary();
  const score = summary.stars;

  const grab = element("span", "sheet-grab");
  grab.setAttribute("aria-hidden", "true");

  const close = element("button", "sheet-close", "Close");
  close.type = "button";
  close.setAttribute("data-focus-id", "close-score");
  close.addEventListener("click", function () {
    dialog.close();
  });

  const top = element("div", "sheet-top");
  top.append(grab, close);

  const title = element("h2", null, "How this score is calculated");
  title.id = "score-dialog-title";

  const intro = element(
    "p",
    "sheet-intro",
    "Air quality counts the most, at 40%. Each factor scores from 1 to 5 using live BuildBPS / enrollment / EUI fields. Multiply by its weight, then add the points.",
  );

  const list = element("div", "factor-list");
  scoreFactors.forEach(function (factor) {
    list.append(renderFactor(factor));
  });

  const formula = element("div", "formula");
  const formulaLabel = element("p", "eyebrow", "Add the weighted points");
  const expression = scoreFactors
    .map(function (factor) {
      return formatPoints(factorHundredths(factor));
    })
    .join(" + ");
  const math = element(
    "p",
    "formula-math",
    expression + " = " + formatPoints(summary.hundredths),
  );
  const result = element("p", "formula-result");
  result.append(
    starRow(score, summary.outOf),
    element("span", "score", score + " out of " + summary.outOf),
  );
  const plain = element(
    "p",
    "formula-plain",
    "That total is " +
      formatPoints(summary.hundredths) +
      " out of 5, shown as " +
      score +
      " out of " +
      summary.outOf +
      ".",
  );
  formula.append(formulaLabel, math, result, plain);

  const sample = element(
    "p",
    "note",
    "Live factors from Boston ledgers. Press Escape to close. Open the capital desk for the district queue.",
  );

  sheet.replaceChildren(top, title, intro, list, formula, sample);

  sheet.onclick = function (event) {
    event.stopPropagation();
  };
  dialog.onclick = function () {
    dialog.close();
  };
  dialog.onclose = syncScoreDialog;
}

function syncScoreDialog() {
  const button = document.getElementById("hero-button");
  const dialog = document.getElementById("score-dialog");
  if (!button || !dialog) return;
  button.setAttribute("aria-expanded", dialog.open ? "true" : "false");
}

function openScoreDialog() {
  const dialog = document.getElementById("score-dialog");
  renderScoreDialog();
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  syncScoreDialog();
  const close = dialog.querySelector(".sheet-close");
  if (close) close.focus();
}

function renderSchool(building, fuse, desk) {
  scoreFactors = buildScoreFactors(building, fuse);
  const summary = healthSummary();
  const stars = summary.stars;

  school = {
    id: building.id,
    district: "Boston Public Schools",
    name: building.name,
    grades:
      (building.neighborhood || "Boston") +
      " · " +
      (building.students2026 || 0).toLocaleString("en-US") +
      " students",
    label: healthLabel(stars),
    score: stars,
    outOf: 5,
    emoji: healthEmoji(stars),
    note:
      "Live from K12-Connect APIs. " +
      building.id +
      " · severity " +
      building.severity +
      " · " +
      (building.studentHours || 0) +
      " student-hours" +
      (fuse ? " · fused need " + Math.round(fuse.posterior * 100) + "%" : "") +
      ". Capital desk: " + deskHref(),
  };

  projects = projectsForBuilding(building.id, desk);
  const surplus = surplusFromDebt(desk);
  SURPLUS_AMOUNT = surplus.amount;
  surplusChoices = surplus.choices;
  VOTE_KEY = "k12-connect-surplus-vote:" + building.id;
  ballot = loadBallot();

  renderHero(school);
  renderProjects(projects);
  renderNote(school.note);
  renderSurplus();
  renderScoreDialog();
}

function dedupeRoster(buildings) {
  // One option per display name — keep the highest student-hours campus
  // so Mel King / multi-site names don't triple in the picker.
  const best = new Map();
  buildings.forEach(function (b) {
    const key = String(b.name || b.id).toLowerCase();
    const prev = best.get(key);
    if (!prev || (b.studentHours || 0) > (prev.studentHours || 0)) best.set(key, b);
  });
  return Array.from(best.values());
}

function fillSchoolSelect(buildings, selectedId) {
  const select = document.getElementById("school-select");
  const sorted = dedupeRoster(buildings)
    .slice()
    .sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  select.replaceChildren();
  sorted.forEach(function (b) {
    const opt = document.createElement("option");
    opt.value = b.id;
    opt.textContent =
      b.name +
      (b.neighborhood ? " · " + b.neighborhood : "") +
      " (" +
      (b.students2026 || 0) +
      ")";
    if (b.id === selectedId) opt.selected = true;
    select.append(opt);
  });
  select.onchange = function () {
    openSchool(select.value, false);
  };
}

function pickDefaultSchool(buildings, desk) {
  const params = new URLSearchParams(window.location.search);
  const wanted = params.get("school");
  if (wanted) {
    const hit = buildings.find(function (b) {
      return b.id === wanted;
    });
    if (hit) return hit;
  }
  const collapseId =
    desk.lanes &&
    desk.lanes.collapse &&
    desk.lanes.collapse[0] &&
    desk.lanes.collapse[0].buildingId;
  if (collapseId) {
    const hit = buildings.find(function (b) {
      return b.id === collapseId;
    });
    if (hit) return hit;
  }
  // Prefer a high-severity neighborhood school over Latin for the health story
  const severe = buildings
    .filter(function (b) {
      return (b.severity || 0) >= 3 && (b.students2026 || 0) > 0;
    })
    .sort(function (a, b) {
      return b.studentHours - a.studentHours;
    });
  return severe[0] || buildings[0];
}

function showBanner(kind, text) {
  const old = document.querySelector(".loading-banner, .error-banner");
  if (old) old.remove();
  const banner = element("p", kind === "error" ? "error-banner" : "loading-banner", text);
  const page = document.querySelector(".page");
  const hero = document.getElementById("hero");
  page.insertBefore(banner, hero);
}

async function boot() {
  showBanner("loading", "Connecting Boston school ledgers…");
  try {
    const [buildingsRes, deskRes] = await Promise.all([
      fetch(apiUrl("/api/buildings")),
      fetch(apiUrl("/api/desk")),
    ]);
    if (!buildingsRes.ok) throw new Error("buildings " + buildingsRes.status);
    if (!deskRes.ok) throw new Error("desk " + deskRes.status);
    const buildingsJson = await buildingsRes.json();
    const desk = await deskRes.json();
    liveRoster = (buildingsJson.buildings || []).filter(function (b) {
      return (b.students2026 || 0) > 0;
    });
    liveDesk = desk;
    if (!liveRoster.length) throw new Error("No buildings returned");

    const selected = pickDefaultSchool(liveRoster, desk);
    fillSchoolSelect(liveRoster, selected.id);

    let fuse = null;
    try {
      const fuseRes = await fetch(
        apiUrl("/api/fuse?buildingId=" + encodeURIComponent(selected.id)),
      );
      if (fuseRes.ok) fuse = await fuseRes.json();
    } catch (e) {
      /* optional */
    }

    const banner = document.querySelector(".loading-banner, .error-banner");
    if (banner) banner.remove();
    renderSchool(selected, fuse, desk);
    renderMap(liveRoster, selected.id, true);
  } catch (error) {
    showBanner(
      "error",
      "Could not load live ledgers (" +
        (error && error.message ? error.message : "error") +
        "). Is the K12-Connect API running?",
    );
    renderNote("Ledgers did not load. Open the capital desk if this site already has a snapshot.");
  }
}

document.addEventListener("keydown", function (event) {
  const dialog = document.getElementById("score-dialog");
  if (event.key === "Escape" && dialog && dialog.open) dialog.close();
});

boot();
