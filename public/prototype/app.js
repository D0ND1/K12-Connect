// Demo data. Lantern Grove School is an invented K-12 campus.
// LIVE_TOGGLE_KEY is declared in campuses.js (loaded first).
const DEMO_SCHOOL = {
  district: "Newton Public Schools",
  name: "Lantern Grove School",
  grades: "Grades K–12",
  label: "Doing great",
  score: 4,
  outOf: 5,
  emoji: "😄",
  note: "Demo data. Lantern Grove School is an invented K–12 campus in Newton Public Schools.",
};

const DEMO_PROJECTS = [
  {
    name: "Upper school roof replacement",
    contractor: "Hemlock Roofing Co.",
    contractorEmail: "hemlock.roofing@demo.k12connect.example",
    boardMember: "Alicia Nguyen",
    boardEmail: "alicia.nguyen@demo.k12connect.example",
    emoji: "🏠",
    color: "#ef6a32",
    tint: "#ffe1d2",
    milestones: [
      { name: "Site and safety setup", done: true },
      { name: "Tear-off of the old membrane", done: true },
      { name: "Deck repairs", done: true },
      { name: "New insulation", done: true },
      { name: "Underlayment and vapor barrier", done: true },
      { name: "New roof membrane", done: true },
      { name: "Flashings and edge metal", done: true },
      { name: "Drainage and overflow drains", done: false },
      { name: "Final inspection", done: false },
      { name: "Punch list and closeout", done: false },
    ],
  },
  {
    name: "Campus HVAC upgrade",
    contractor: "Bay State Climate Systems",
    contractorEmail: "baystate.climate@demo.k12connect.example",
    boardMember: "David Okonkwo",
    boardEmail: "david.okonkwo@demo.k12connect.example",
    emoji: "🌬️",
    color: "#3b82f6",
    tint: "#dceaff",
    milestones: [
      { name: "Design and permits", done: true },
      { name: "Equipment ordered", done: true },
      { name: "Temporary cooling plan", done: true },
      { name: "Main office units swapped", done: true },
      { name: "Upper school wing started", done: true },
      { name: "Lower school wing", done: false },
      { name: "Gym and cafeteria units", done: false },
      { name: "Controls and sensors", done: false },
      { name: "Test and balance", done: false },
      { name: "Filter and training handover", done: false },
      { name: "Commissioning", done: false },
      { name: "Final inspection", done: false },
    ],
  },
  {
    name: "Lower school playground",
    contractor: "Playwell New England",
    contractorEmail: "playwell.newengland@demo.k12connect.example",
    boardMember: "Priya Shah",
    boardEmail: "priya.shah@demo.k12connect.example",
    emoji: "🛝",
    color: "#12a36a",
    tint: "#d8f8e8",
    milestones: [
      { name: "Site prep and safety fencing", done: true },
      { name: "Old equipment removed", done: true },
      { name: "New play structure installed", done: true },
      { name: "Safety surfacing poured", done: true },
      { name: "Fencing and benches", done: true },
      { name: "Final inspection and opening", done: false },
    ],
  },
  {
    name: "Gym floor refinishing",
    contractor: "Court & Grain Athletics",
    contractorEmail: "court.grain@demo.k12connect.example",
    boardMember: "Jonah Ellis",
    boardEmail: "jonah.ellis@demo.k12connect.example",
    emoji: "🏀",
    color: "#f43f7a",
    tint: "#ffe0ea",
    milestones: [
      { name: "Floor inspected and mapped", done: true },
      { name: "Bleachers rolled back and area prepped", done: true },
      { name: "Sanding", done: false },
      { name: "First recoating", done: false },
      { name: "Second recoating", done: false },
      { name: "Game lines and logos", done: false },
      { name: "Cure time", done: false },
      { name: "Reinstall equipment and reopen", done: false },
    ],
  },
  {
    name: "Science lab renovation",
    contractor: "LabLine Fit-Out",
    contractorEmail: "labline.fitout@demo.k12connect.example",
    boardMember: "Marisol Vega",
    boardEmail: "marisol.vega@demo.k12connect.example",
    emoji: "🔬",
    color: "#7c5cfc",
    tint: "#e6e0ff",
    milestones: [
      { name: "Demo and abatement", done: true },
      { name: "New casework delivered", done: true },
      { name: "Utilities rough-in", done: true },
      { name: "Fume hoods set", done: true },
      { name: "Finishes and flooring", done: false },
      { name: "Safety fixtures and eyewash", done: false },
      { name: "Furnishings and stools", done: false },
      { name: "Inspection and punch list", done: false },
    ],
  },
];

const DEMO_SURPLUS_AMOUNT = 120000;
const DEMO_VOTE_KEY = "lantern-grove-surplus-vote";

const DEMO_SURPLUS_CHOICES = [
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

const DEMO_SCORE_FACTORS = [
  {
    id: "air",
    name: "Air quality during construction",
    emoji: "🍃",
    color: "#0f9f6e",
    tint: "#d8f8e8",
    weightPercent: 40,
    score: 5,
    value: "AQI 42",
    detail: "In classrooms beside the work",
    rule: "AQI 0–50 scores 5",
  },
  {
    id: "hours",
    name: "Hours of school time lost",
    emoji: "⏱️",
    color: "#ef6a32",
    tint: "#ffe1d2",
    weightPercent: 25,
    score: 3,
    value: "28 hours",
    detail: "Class time lost to repairs this term",
    rule: "21–35 hours scores 3",
  },
  {
    id: "noise",
    name: "Noise level during construction",
    emoji: "🔊",
    color: "#3b82f6",
    tint: "#dceaff",
    weightPercent: 20,
    score: 4,
    value: "61 dB",
    detail: "Typical level in nearby classrooms",
    rule: "55–64 dB scores 4",
  },
  {
    id: "students",
    name: "Students affected",
    emoji: "🎒",
    color: "#7c5cfc",
    tint: "#e6e0ff",
    weightPercent: 15,
    score: 3,
    value: "180 of 800",
    detail: "22.5% of enrolled students",
    rule: "21–35% affected scores 3",
  },
];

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
  deficient: 2,
  replace: 2,
};

const voterRoles = [
  { id: "student", label: "Student" },
  { id: "parent", label: "Parent" },
  { id: "staff", label: "Staff" },
];

let school = cloneData(DEMO_SCHOOL);
let projects = DEMO_PROJECTS.map(projectWithPercent);
let surplusChoices = cloneData(DEMO_SURPLUS_CHOICES);
let scoreFactors = cloneData(DEMO_SCORE_FACTORS);
let SURPLUS_AMOUNT = DEMO_SURPLUS_AMOUNT;
let VOTE_KEY = DEMO_VOTE_KEY;
let usingLive = false;
let liveRoster = [];
let liveDesk = null;
let liveRequest = 0;
let ballot = { role: null, choice: null };
let voteMessage = "";
let voteAlert = false;
let dialogsWired = false;
let openInfoName = null;

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function clampPercent(value) {
  const rounded = Math.round(Number(value));
  if (Number.isNaN(rounded)) return 0;
  return Math.min(100, Math.max(0, rounded));
}

function milestoneStats(milestones) {
  const total = milestones && milestones.length ? milestones.length : 0;
  const done = total
    ? milestones.filter(function (step) {
        return step.done;
      }).length
    : 0;
  return { done: done, total: total, percent: total ? clampPercent((done / total) * 100) : 0 };
}

function projectWithPercent(project) {
  const copy = cloneData(project);
  if (copy.milestones && copy.milestones.length) {
    copy.percent = milestoneStats(copy.milestones).percent;
  } else {
    copy.percent = clampPercent(copy.percent);
  }
  return copy;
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

function seedRand(id) {
  var h = 2166136261;
  var str = String(id || "demo");
  for (var i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function rand() {
    h = Math.imul(h ^ (h >>> 16), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function pickSeeded(rand, list) {
  return list[Math.floor(rand() * list.length) % list.length];
}

function factorsForStars(stars, rand) {
  var presets = {
    5: [5, 5, 5, 5],
    4: [5, 3, 4, 3],
    3: [3, 3, 3, 3],
    2: [2, 2, 2, 2],
    1: [1, 1, 2, 1],
  };
  var scores = presets[stars] || presets[4];
  var airVal = [55, 48, 42, 38, 31][scores[0] - 1] - Math.floor(rand() * 5);
  var hoursVal = [48, 36, 28, 18, 8][scores[1] - 1] + Math.floor(rand() * 4);
  var noiseVal = [78, 70, 61, 54, 46][scores[2] - 1] + Math.floor(rand() * 3);
  var studentsVal = [45, 32, 22, 12, 6][scores[3] - 1];
  var enrolled = 400 + Math.floor(rand() * 1600);
  var affected = Math.round((studentsVal / 100) * enrolled);
  return [
    { id: "air", name: "Air quality during construction", emoji: "🍃", color: "#0f9f6e", tint: "#d8f8e8", weightPercent: 40, score: scores[0], value: "AQI " + airVal, detail: "In classrooms beside the work", rule: "AQI 0–50 scores 5" },
    { id: "hours", name: "Hours of school time lost", emoji: "⏱️", color: "#ef6a32", tint: "#ffe1d2", weightPercent: 25, score: scores[1], value: hoursVal + " hours", detail: "Class time lost to repairs this term", rule: "21–35 hours scores 3" },
    { id: "noise", name: "Noise level during construction", emoji: "🔊", color: "#3b82f6", tint: "#dceaff", weightPercent: 20, score: scores[2], value: noiseVal + " dB", detail: "Typical level in nearby classrooms", rule: "55–64 dB scores 4" },
    { id: "students", name: "Students affected", emoji: "🎒", color: "#7c5cfc", tint: "#e6e0ff", weightPercent: 15, score: scores[3], value: affected + " of " + enrolled, detail: (Math.round((affected / enrolled) * 1000) / 10) + "% of enrolled students", rule: "21–35% affected scores 3" },
  ];
}

var DEMO_PROJECT_TEMPLATES = [
  { name: "Roof replacement", emoji: "🏠", color: "#ef6a32", tint: "#ffe1d2", steps: ["Site and safety setup", "Tear-off of the old membrane", "Deck repairs", "New insulation", "Underlayment and vapor barrier", "New roof membrane", "Flashings and edge metal", "Drainage and overflow drains", "Final inspection", "Punch list and closeout"] },
  { name: "HVAC upgrade", emoji: "🌬️", color: "#3b82f6", tint: "#dceaff", steps: ["Design and permits", "Equipment ordered", "Temporary cooling plan", "Main office units swapped", "Upper wing started", "Lower wing", "Gym and cafeteria units", "Controls and sensors", "Test and balance", "Commissioning"] },
  { name: "Playground renewal", emoji: "🛝", color: "#12a36a", tint: "#d8f8e8", steps: ["Site prep and safety fencing", "Old equipment removed", "New play structure installed", "Safety surfacing poured", "Fencing and benches", "Final inspection and opening"] },
  { name: "Gym floor refinishing", emoji: "🏀", color: "#f43f7a", tint: "#ffe0ea", steps: ["Floor inspected and mapped", "Area prepped", "Sanding", "First recoating", "Second recoating", "Game lines and logos", "Cure time", "Reopen"] },
  { name: "Science lab renovation", emoji: "🔬", color: "#7c5cfc", tint: "#e6e0ff", steps: ["Demo and abatement", "New casework delivered", "Utilities rough-in", "Fume hoods set", "Finishes and flooring", "Safety fixtures", "Furnishings", "Inspection"] },
  { name: "Window replacement", emoji: "🪟", color: "#0ea5a0", tint: "#d7f6f3", steps: ["Survey and measurements", "Frames ordered", "Classroom wing started", "Hallway windows", "Seal and flash", "Final inspection"] },
  { name: "Accessibility upgrades", emoji: "♿", color: "#7c5cfc", tint: "#e6e0ff", steps: ["Entry ramp design", "Door operators", "Restroom stalls", "Signage and wayfinding", "Inspection"] },
  { name: "Cafeteria renovation", emoji: "🍽️", color: "#ef6a32", tint: "#ffe1d2", steps: ["Kitchen shut-down plan", "Serving line demo", "New equipment set", "Flooring and paint", "Health inspection", "Reopen"] },
];

var DEMO_CONTRACTORS = [
  {
    name: "Hemlock Roofing Co.",
    email: "hemlock.roofing@demo.k12connect.example",
    trades: ["roof"],
  },
  {
    name: "Bay State Climate Systems",
    email: "baystate.climate@demo.k12connect.example",
    trades: ["air-vent", "boilers", "preventive"],
  },
  {
    name: "Playwell New England",
    email: "playwell.newengland@demo.k12connect.example",
    trades: ["playground", "outdoor"],
  },
  {
    name: "Court & Grain Athletics",
    email: "court.grain@demo.k12connect.example",
    trades: ["gym", "outdoor"],
  },
  {
    name: "LabLine Fit-Out",
    email: "labline.fitout@demo.k12connect.example",
    trades: ["lab", "interior"],
  },
  {
    name: "Harbor Glass & Sash",
    email: "harbor.glass@demo.k12connect.example",
    trades: ["envelope", "windows"],
  },
  {
    name: "All Access Builders",
    email: "allaccess.builders@demo.k12connect.example",
    trades: ["access", "desk"],
  },
  {
    name: "Commons Kitchen Works",
    email: "commons.kitchen@demo.k12connect.example",
    trades: ["kitchen"],
  },
  {
    name: "BrightRoom Interiors",
    email: "brightroom.interiors@demo.k12connect.example",
    trades: ["interior"],
  },
  {
    name: "North End Mechanical",
    email: "northend.mech@demo.k12connect.example",
    trades: ["boilers", "air-vent", "preventive"],
  },
  {
    name: "Seaport Envelope Partners",
    email: "seaport.envelope@demo.k12connect.example",
    trades: ["envelope", "roof", "windows"],
  },
];

function contractorsForTrade(trade) {
  const key = String(trade || "").toLowerCase();
  const matched = DEMO_CONTRACTORS.filter(function (vendor) {
    return (vendor.trades || []).indexOf(key) !== -1;
  });
  return matched.length ? matched : DEMO_CONTRACTORS;
}

var DEMO_BOARD = [
  { name: "Alicia Nguyen", email: "alicia.nguyen@demo.k12connect.example" },
  { name: "David Okonkwo", email: "david.okonkwo@demo.k12connect.example" },
  { name: "Priya Shah", email: "priya.shah@demo.k12connect.example" },
  { name: "Jonah Ellis", email: "jonah.ellis@demo.k12connect.example" },
  { name: "Marisol Vega", email: "marisol.vega@demo.k12connect.example" },
  { name: "Helen Park", email: "helen.park@demo.k12connect.example" },
  { name: "Marcus Bell", email: "marcus.bell@demo.k12connect.example" },
];

var DEMO_VOTE_TEMPLATES = [
  { id: "shade", name: "Playground shade sails", emoji: "⛱️", color: "#12a36a", tint: "#d8f8e8", cost: 28000 },
  { id: "nook", name: "Library reading nook", emoji: "📚", color: "#7c5cfc", tint: "#e6e0ff", cost: 18500 },
  { id: "sound", name: "Cafeteria quiet panels", emoji: "🍽️", color: "#ef6a32", tint: "#ffe1d2", cost: 42000 },
  { id: "lights", name: "Walkway lights and bike racks", emoji: "🚲", color: "#3b82f6", tint: "#dceaff", cost: 15000 },
  { id: "kits", name: "Science starter kits", emoji: "🔬", color: "#f43f7a", tint: "#ffe0ea", cost: 22400 },
  { id: "garden", name: "School garden beds", emoji: "🌱", color: "#12a36a", tint: "#d8f8e8", cost: 12000 },
  { id: "music", name: "Practice-room sound doors", emoji: "🎵", color: "#7c5cfc", tint: "#e6e0ff", cost: 26000 },
];

function seededProjects(campusId, rand) {
  var count = 3 + Math.floor(rand() * 3); // 3-5
  var used = {};
  var out = [];
  while (out.length < count) {
    var tmpl = DEMO_PROJECT_TEMPLATES[Math.floor(rand() * DEMO_PROJECT_TEMPLATES.length)];
    if (used[tmpl.name]) continue;
    used[tmpl.name] = true;
    var doneCount = 1 + Math.floor(rand() * Math.max(1, tmpl.steps.length - 1));
    if (doneCount >= tmpl.steps.length) doneCount = tmpl.steps.length - 1;
    var contractor = pickSeeded(rand, DEMO_CONTRACTORS);
    var board = pickSeeded(rand, DEMO_BOARD);
    out.push({
      name: tmpl.name,
      contractor: contractor.name,
      contractorEmail: contractor.email,
      boardMember: board.name,
      boardEmail: board.email,
      emoji: tmpl.emoji,
      color: tmpl.color,
      tint: tmpl.tint,
      milestones: tmpl.steps.map(function (step, index) {
        return { name: step, done: index < doneCount };
      }),
    });
  }
  return out.map(projectWithPercent);
}

function seededVotes(campusId, rand) {
  var used = {};
  var choices = [];
  while (choices.length < 5) {
    var tmpl = DEMO_VOTE_TEMPLATES[Math.floor(rand() * DEMO_VOTE_TEMPLATES.length)];
    if (used[tmpl.id]) continue;
    used[tmpl.id] = true;
    choices.push({
      id: tmpl.id + "-" + campusId,
      name: tmpl.name,
      cost: tmpl.cost + Math.floor(rand() * 8) * 500,
      emoji: tmpl.emoji,
      color: tmpl.color,
      tint: tmpl.tint,
      votes: {
        student: 8 + Math.floor(rand() * 22),
        parent: 6 + Math.floor(rand() * 18),
        staff: 2 + Math.floor(rand() * 12),
      },
    });
  }
  return choices;
}

function readSchoolId() {
  var id = null;
  if (typeof queryParam === "function") id = queryParam("school");
  if (!id) {
    try {
      var search = window.location.search || "";
      if (!search && (window.location.href || "").indexOf("?") !== -1) {
        search = window.location.href.slice(window.location.href.indexOf("?"));
        if (search.indexOf("#") !== -1) search = search.slice(0, search.indexOf("#"));
      }
      if (search && typeof URLSearchParams === "function") id = new URLSearchParams(search).get("school");
    } catch (error) {}
  }
  if (!id) {
    try { id = localStorage.getItem("k12-selected-school"); } catch (error) {}
  }
  return id;
}

function applyDemoData() {
  var id = readSchoolId();
  var campus = typeof findDemoSchool === "function" ? findDemoSchool(id) : null;
  var rand = seedRand(campus ? campus.id : "lantern-grove");
  if (campus) {
    if (typeof rememberSchool === "function") rememberSchool(campus.id);
    school = {
      id: campus.id,
      district: campus.district,
      name: campus.name,
      grades: campus.grades || "Grades K–12",
      label: campus.label,
      score: campus.score,
      outOf: campus.outOf || 5,
      emoji: campus.emoji,
      committeeName: schoolCommitteeName(campus.name),
      email: schoolSuggestionEmail({ name: campus.name }),
      note: "Demo data. Health scores, repairs, and votes are made up for this prototype. " + campus.name + " is a real campus in " + campus.district + ".",
    };
    projects = seededProjects(campus.id, rand);
    surplusChoices = seededVotes(campus.id, rand);
    scoreFactors = factorsForStars(campus.score, rand);
    SURPLUS_AMOUNT = 90000 + Math.floor(rand() * 80) * 500;
    VOTE_KEY = DEMO_VOTE_KEY + ":" + campus.id;
  } else {
    school = cloneData(DEMO_SCHOOL);
    if (id) {
      school.note = "We could not find a school matching “" + id + "”. Showing the default prototype campus instead. Demo data. Health scores, repairs, and votes are made up for this prototype.";
    } else {
      school.note = "Demo data. Health scores, repairs, and votes are made up for this prototype.";
    }
    projects = DEMO_PROJECTS.map(projectWithPercent);
    surplusChoices = cloneData(DEMO_SURPLUS_CHOICES);
    scoreFactors = cloneData(DEMO_SCORE_FACTORS);
    SURPLUS_AMOUNT = DEMO_SURPLUS_AMOUNT;
    VOTE_KEY = DEMO_VOTE_KEY;
  }
  usingLive = false;
  ballot = loadBallot();
}

function renderAll() {
  renderHero(school);
  renderProjects(projects);
  renderNote(school.note);
  renderSurplus();
  renderScoreDialog();
}

function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

function closeOpenSheets() {
  closeDialog(document.getElementById("info-dialog"));
  closeDialog(document.getElementById("score-dialog"));
}

function isDialogOpen(id) {
  const dialog = document.getElementById(id);
  return !!(dialog && dialog.open);
}

function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function setStatus(text, kind) {
  const status = document.getElementById("data-status");
  if (!status) return;
  status.textContent = text || "";
  status.classList.remove("is-error", "is-live");
  if (kind) status.classList.add(kind);
  var bar = document.getElementById("status-bar");
  if (bar) {
    bar.classList.toggle("is-error", kind === "is-error");
    if (kind === "is-live") bar.classList.add("is-live");
  }
  var bar = document.getElementById("status-bar");
  if (bar) {
    bar.classList.toggle("is-error", kind === "is-error");
    if (kind === "is-live") bar.classList.add("is-live");
  }
}

function syncLiveToggle(checked) {
  const toggle = document.getElementById("live-toggle");
  if (!toggle) return;
  toggle.checked = !!checked;
  toggle.setAttribute("aria-checked", checked ? "true" : "false");
  var label = document.getElementById("toggle-label");
  if (label) label.textContent = checked ? "Real data" : "Demo data";
  var bar = document.getElementById("status-bar");
  if (bar) {
    bar.classList.toggle("is-live", !!checked);
    if (!checked) bar.classList.remove("is-error");
  }
}

function readLivePreference() {
  try {
    var raw = localStorage.getItem(LIVE_TOGGLE_KEY);
    if (raw === null || raw === undefined) return true;
    return raw === "1";
  } catch (error) {
    return true;
  }
}

function saveLivePreference(on) {
  try {
    localStorage.setItem(LIVE_TOGGLE_KEY, on ? "1" : "0");
  } catch (error) {
    /* localStorage can be blocked; the toggle still works for this visit */
  }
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
  button.setAttribute("aria-expanded", isDialogOpen("score-dialog") ? "true" : "false");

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
  document.title = data.name + " · School health";
}

function metaItem(label, value) {
  const wrap = element("div");
  wrap.append(element("dt", null, label), element("dd", null, value));
  return wrap;
}

function firstEmail() {
  for (var i = 0; i < arguments.length; i += 1) {
    var value = arguments[i];
    if (value && String(value).indexOf("@") !== -1) return String(value);
  }
  return null;
}

function isRealEmail(email) {
  if (!email) return false;
  const value = String(email).trim().toLowerCase();
  if (value.indexOf("@") === -1) return false;
  // Never surface prototype placeholder inboxes on the live path.
  if (value.indexOf("@demo.k12connect.example") !== -1) return false;
  if (value.indexOf("example.com") !== -1) return false;
  return true;
}

function emailButton(name, email, projectName) {
  if (!isRealEmail(email)) return null;
  var link = document.createElement("a");
  link.className = "email-button";
  link.href = "mailto:" + email + "?subject=" + encodeURIComponent("Question about " + projectName + " at " + school.name);
  link.setAttribute("aria-label", "Email " + name);
  link.title = email;
  link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path fill="currentColor" d="M3.5 6.5A2.5 2.5 0 0 1 6 4h12a2.5 2.5 0 0 1 2.5 2.5v11A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-11Zm2.1.5 6.4 4.4L18.4 7H5.6Zm13.4 1.4-6.6 4.5a1.2 1.2 0 0 1-1.4 0L4.4 8.4V17c0 .55.45 1 1 1h12c.55 0 1-.45 1-1V8.4Z"/></svg>';
  return link;
}

function contactItem(label, name, email, projectName) {
  const wrap = element("div");
  const dd = element("dd", "contact");
  dd.append(element("span", "contact-name", name || "Not on file"));
  const mail = emailButton(name, email, projectName);
  if (mail) dd.append(mail);
  wrap.append(element("dt", null, label), dd);
  return wrap;
}

function schoolCommitteeName(campusName) {
  const base = String(campusName || school.name || "This school")
    .replace(/\s+School$/i, "")
    .trim();
  return base + " School Site Council";
}

function schoolSuggestionEmail(campus) {
  if (campus && campus.email) return String(campus.email).trim();
  if (school && school.email) return String(school.email).trim();
  // Public BPS School Committee inbox — subject/body name the campus.
  return "schoolcommittee@bostonpublicschools.org";
}

function renderSuggestCta() {
  const campusName = school.name || "this school";
  const committee = school.committeeName || schoolCommitteeName(campusName);
  const email = schoolSuggestionEmail(school);
  const subject = "Facility suggestion for " + campusName;
  const body =
    "Hello " +
    committee +
    ",\n\nI have a suggestion for improvements at " +
    campusName +
    ":\n\n";

  const aside = element("aside", "suggest-cta");
  aside.setAttribute("aria-label", "Suggest an improvement");

  const copy = element("div", "suggest-cta-copy");
  copy.append(
    element("p", "suggest-cta-eyebrow", "No fixes queued here"),
    element(
      "h3",
      null,
      committee + " wants to hear from families",
    ),
    element(
      "p",
      null,
      "This campus does not have capital fixes or improvements lined up right now. Share a classroom, playground, or building idea with the " +
        committee +
        ".",
    ),
  );

  const link = document.createElement("a");
  link.className = "suggest-cta-button";
  link.href =
    "mailto:" +
    email +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body);
  link.textContent = "Email " + committee;
  link.setAttribute(
    "aria-label",
    "Email " + committee + " at " + email + " with a facility suggestion",
  );

  const meta = element("p", "suggest-cta-meta", email);

  aside.append(copy, link, meta);
  return aside;
}

function renderProjects(items) {
  const list = document.getElementById("project-list");
  const heading = document.getElementById("repairs-heading");
  if (heading) {
    const allProposed =
      items.length > 0 &&
      items.every(function (project) {
        return project.liveSource && project.liveSource.mode === "adaptive";
      });
    heading.textContent = !items.length
      ? "Suggest an improvement"
      : allProposed
        ? "Proposed next fixes"
        : "Fixes in progress";
  }
  if (!items.length) {
    list.classList.remove("is-odd");
    list.replaceChildren(renderSuggestCta());
    syncInfoButtons();
    return;
  }
  const visible = items.slice(0, 5);
  list.classList.toggle("is-odd", visible.length % 2 === 1);
  const cards = visible.map(function (project) {
    const percent = clampPercent(project.percent);
    const card = element("article", "card");

    const head = element("div", "card-head");
    const icon = element("span", "icon", project.emoji);
    icon.style.background = project.tint;
    icon.setAttribute("aria-hidden", "true");
    const info = element("button", "info-button", "ⓘ");
    info.type = "button";
    info.setAttribute(
      "aria-label",
      "How " +
        project.name +
        " percent " +
        (project.progressLabel || "complete") +
        " is calculated",
    );
    info.setAttribute("aria-haspopup", "dialog");
    info.setAttribute("aria-controls", "info-dialog");
    info.setAttribute("aria-expanded", "false");
    info.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      openInfoDialog(project);
    });
    head.append(icon, element("h3", null, project.name), info);
    card.append(head);

    if (project.blurb) {
      card.append(element("p", "card-blurb", project.blurb));
    }

    const row = element("div", "progress-row");
    const track = element("div", "track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(percent));
    const progressNoun =
      project.progressLabel ||
      (project.liveSource && project.liveSource.mode === "adaptive"
        ? "programming"
        : "complete");
    track.setAttribute(
      "aria-label",
      project.name + ", " + percent + " percent " + progressNoun,
    );

    const fill = element("div", "fill");
    fill.style.width = percent + "%";
    fill.style.background = project.color;
    track.append(fill);

    const pct = element("span", "pct", percent + "%");
    if (project.progressHint) {
      pct.title = project.progressHint;
    }
    row.append(track, pct);

    if (project.progressHint) {
      card.append(element("p", "progress-hint", project.progressHint));
    }

    const meta = element("dl", "meta");
    meta.append(
      contactItem(
        project.ownerLabel || "Contractor",
        project.contractor,
        project.contractorEmail,
        project.name,
      ),
      contactItem(
        project.windowLabel || "Board member",
        project.boardMember,
        project.boardEmail,
        project.name,
      ),
    );

    card.append(row, meta);
    return card;
  });

  list.replaceChildren.apply(list, cards);
  syncInfoButtons();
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
    voteMessage = usingLive
      ? "This browser could not save the vote."
      : "This browser could not save the demo vote.";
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
  if (!ballot.choice) {
    return usingLive ? "Tap a project to cast your vote." : "Tap a project to cast your demo vote.";
  }
  return usingLive
    ? "Your vote is saved in this browser."
    : "Your demo vote is saved in this browser.";
}

function renderBudget() {
  const card = element("div", "budget");
  card.append(
    element("p", "budget-pill", usingLive ? "Live surplus" : "Demo data"),
    element("p", "budget-amount", money(SURPLUS_AMOUNT)),
    element(
      "p",
      "budget-caption",
      usingLive
        ? "Suggested surplus slice from capital-desk totals. Votes start at zero — only ballots cast here count."
        : "Demo surplus for repair priorities. Not a real election.",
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
  const focus = document.activeElement;
  const focusId = focus && focus.getAttribute && focus.getAttribute("data-focus-id");
  const rows = choiceRows();
  const percents = votePercents(rows);

  const top = element("div", "surplus-top");
  top.append(renderBudget(), renderRolePicker());

  const list = element("div", "surplus-options");
  rows.forEach(function (row, index) {
    list.append(renderChoice(row, percents[index]));
  });

  const summaryLabel = element("p", "voter-label", "Votes so far");
  summaryLabel.style.margin = "18px 8px 0";
  const summaryNote = element(
    "p",
    "voter-equal",
    usingLive
      ? "Live mode starts at zero. Only votes cast in this browser are counted."
      : "Counts include the demo starting totals plus any vote saved in this browser.",
  );

  const foot = element("div", "vote-foot");
  const hint = element("p", voteAlert ? "vote-hint is-alert" : "vote-hint");
  hint.setAttribute("aria-live", "polite");
  hint.textContent = voteMessage || defaultVoteMessage();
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
  const demoNote = element(
    "p",
    "note",
    usingLive
      ? "Each ballot counts once on this device. Package costs are suggestions, not an official ballot."
      : "Demo data. Each ballot counts once, including the made-up ones and the vote saved on this device.",
  );

  root.replaceChildren(
    top,
    list,
    summaryLabel,
    summaryNote,
    renderSummary(rows),
    foot,
    demoNote,
  );

  if (focusId) {
    const next = root.querySelector('[data-focus-id="' + focusId + '"]');
    if (next) next.focus();
  }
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
    closeDialog(dialog);
  });

  const top = element("div", "sheet-top");
  top.append(grab, close);

  const title = element("h2", null, "How this score is calculated");
  title.id = "score-dialog-title";

  const intro = element(
    "p",
    "sheet-intro",
    "Air quality counts the most, at 40%. Each factor scores from 1 to 5. Multiply by its weight, then add the points.",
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

  const demoNote = element(
    "p",
    "note",
    usingLive
      ? "These factors come from the live K12-Connect ledgers for this campus. Press Escape to close."
      : "Demo data. These factors are made-up measurements for Lantern Grove School. Press Escape to close.",
  );

  sheet.replaceChildren(top, title, intro, list, formula, demoNote);
}

function renderInfoDialog(project) {
  const sheet = document.getElementById("info-sheet");
  const percent = clampPercent(project.percent);
  const grab = element("span", "sheet-grab");
  grab.setAttribute("aria-hidden", "true");

  const close = element("button", "sheet-close", "Close");
  close.type = "button";
  close.addEventListener("click", function () {
    closeDialog(document.getElementById("info-dialog"));
  });

  const top = element("div", "sheet-top");
  top.append(grab, close);

  const title = element(
    "h2",
    null,
    project.liveSource && project.liveSource.mode === "adaptive"
      ? "How this programming percent is calculated"
      : "How this percent is calculated",
  );
  title.id = "info-dialog-title";

  const intro = element(
    "p",
    "sheet-intro",
    project.name +
      " is " +
      percent +
      "% " +
      (project.progressLabel === "programming"
        ? "through programming readiness"
        : project.progressLabel === "estimated"
          ? "by desk estimate"
          : "complete") +
      ".",
  );

  const body = element("div");
  const math = element("div", "info-math");

  if (project.milestones && project.milestones.length) {
    const stats = milestoneStats(project.milestones);
    const adaptive = project.liveSource && project.liveSource.mode === "adaptive";
    const stageWord = adaptive ? "programming stages" : "milestones";
    const lead = element(
      "p",
      "sheet-intro",
      stats.done +
        " of " +
        stats.total +
        " " +
        stageWord +
        " → " +
        stats.done +
        " ÷ " +
        stats.total +
        " = " +
        stats.percent +
        "%",
    );
    const list = element("ul", "step-list");
    project.milestones.forEach(function (step) {
      const item = element("li", step.done ? "step is-done" : "step is-open");
      const mark = element("span", "step-mark", step.done ? "✓" : "");
      mark.setAttribute("aria-hidden", "true");
      const copy = element("div", "step-copy");
      copy.append(
        element("p", "step-name", step.name),
        element(
          "p",
          "step-state",
          step.done
            ? adaptive
              ? "Reached"
              : "Done"
            : adaptive
              ? "Next up"
              : "Not done",
        ),
      );
      item.append(mark, copy);
      list.append(item);
    });
    math.append(
      element("p", "eyebrow", adaptive ? "Programming" : "Milestones"),
      element(
        "p",
        "formula-math",
        stats.done + " ÷ " + stats.total + " = " + stats.percent + "%",
      ),
      element(
        "p",
        "formula-plain",
        adaptive
          ? "The bar is programming readiness from facility signals, not construction complete."
          : "The bar on the card uses this same number.",
      ),
    );
    body.append(lead, list, math);
    if (project.liveSource) {
      const mode = project.liveSource.mode;
      body.append(
        element(
          "p",
          "sheet-intro",
          mode === "adaptive"
            ? "Proposed from this campus’s live facility signals. Stages below are programming readiness — not a claim that construction already happened."
            : "Tied to the live capital desk for this campus. Any percent without field reports is clearly marked as an estimate.",
        ),
      );
      const fields = element("dl", "live-fields");
      (project.liveSource.fields || []).forEach(function (field) {
        const row = element("div");
        row.append(element("dt", null, field.label), element("dd", null, field.value));
        fields.append(row);
      });
      if (project.liveSource.fields && project.liveSource.fields.length) {
        body.append(fields);
      }
    }
  } else if (project.liveSource) {
    const source = project.liveSource;
    if (source.mode === "adaptive") {
      body.append(
        element(
          "p",
          "sheet-intro",
          "This package was proposed from this campus’s live BuildBPS / energy signals — the same kind of next-step work a facilities desk would line up for voting and programming.",
        ),
      );
    } else if (source.mode === "percent-only") {
      body.append(
        element(
          "p",
          "sheet-intro",
          "The live source only provides a percent complete for this card, with no milestone or budget breakdown.",
        ),
      );
    } else {
      body.append(
        element(
          "p",
          "sheet-intro",
          "The live ledgers do not include a milestone checklist. This percent is estimated from capital-desk fields.",
        ),
      );
    }
    const fields = element("dl", "live-fields");
    (source.fields || []).forEach(function (field) {
      const row = element("div");
      row.append(element("dt", null, field.label), element("dd", null, field.value));
      fields.append(row);
    });
    math.append(
      element("p", "eyebrow", "Estimate"),
      element("p", "formula-math", source.formula || percent + "%"),
      element("p", "formula-plain", "The bar on the card shows " + percent + "%."),
    );
    if (source.fields && source.fields.length) body.append(fields);
    body.append(math);
  } else {
    body.append(
      element(
        "p",
        "sheet-intro",
        "The live source only provides a percent complete for this card, with no milestone or budget breakdown.",
      ),
    );
    math.append(
      element("p", "eyebrow", "Reported complete"),
      element("p", "formula-math", percent + "%"),
      element("p", "formula-plain", "The bar on the card uses this same number."),
    );
    body.append(math);
  }

  const note = element(
    "p",
    "note",
    (project.ownerLabel || "Contractor") +
      ": " +
      project.contractor +
      ". " +
      (project.windowLabel || "Board member") +
      ": " +
      project.boardMember +
      ". Press Escape to close.",
  );

  sheet.replaceChildren(top, title, intro, body, note);
}

function syncScoreDialog() {
  const button = document.getElementById("hero-button");
  const dialog = document.getElementById("score-dialog");
  if (!button || !dialog) return;
  button.setAttribute("aria-expanded", dialog.open ? "true" : "false");
}

function syncInfoButtons() {
  const open = isDialogOpen("info-dialog");
  document.querySelectorAll(".info-button").forEach(function (button) {
    const label = button.getAttribute("aria-label") || "";
    const mine = open && openInfoName && label.indexOf(openInfoName) !== -1;
    button.setAttribute("aria-expanded", mine ? "true" : "false");
  });
}

function openScoreDialog() {
  closeDialog(document.getElementById("info-dialog"));
  const dialog = document.getElementById("score-dialog");
  renderScoreDialog();
  openDialog(dialog);
  syncScoreDialog();
  const close = dialog.querySelector(".sheet-close");
  if (close) close.focus();
}

function openInfoDialog(project) {
  openInfoName = project.name;
  closeDialog(document.getElementById("score-dialog"));
  const dialog = document.getElementById("info-dialog");
  renderInfoDialog(project);
  openDialog(dialog);
  syncInfoButtons();
  const close = dialog.querySelector(".sheet-close");
  if (close) close.focus();
}

// Back is a real <a href="index.html"> in school.html. Do not intercept it.

function wireDialogs() {
  if (dialogsWired) return;
  dialogsWired = true;

  const scoreDialog = document.getElementById("score-dialog");
  const scoreSheet = document.getElementById("score-sheet");
  const infoDialog = document.getElementById("info-dialog");
  const infoSheet = document.getElementById("info-sheet");

  scoreSheet.addEventListener("click", function (event) {
    event.stopPropagation();
  });
  scoreDialog.addEventListener("click", function () {
    closeDialog(scoreDialog);
  });
  scoreDialog.addEventListener("close", syncScoreDialog);

  infoSheet.addEventListener("click", function (event) {
    event.stopPropagation();
  });
  infoDialog.addEventListener("click", function () {
    closeDialog(infoDialog);
  });
  infoDialog.addEventListener("close", function () {
    openInfoName = null;
    syncInfoButtons();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (infoDialog.open) closeDialog(infoDialog);
    else if (scoreDialog.open) closeDialog(scoreDialog);
  });
}

function conditionScore(label) {
  if (!label) return null;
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
  if (studentHours <= 800) return 5;
  if (studentHours <= 1600) return 4;
  if (studentHours <= 2800) return 3;
  if (studentHours <= 4500) return 2;
  return 1;
}

function hoursLostValue(studentHours) {
  return Math.round(studentHours / 20) + " hours";
}

function affectedScore(severity, students) {
  if (severity <= 1) return 5;
  if (severity === 2) return 4;
  if (severity === 3) return students >= 700 ? 2 : 3;
  if (severity >= 4) return students >= 500 ? 2 : 3;
  return 3;
}

function plantScore(boilers, ventilation) {
  const parts = [conditionScore(boilers), conditionScore(ventilation)].filter(
    function (v) {
      return v != null;
    },
  );
  if (!parts.length) return 4;
  return Math.round(
    parts.reduce(function (a, b) {
      return a + b;
    }, 0) / parts.length,
  );
}

function buildScoreFactors(building, fuse) {
  const airRaw = conditionScore(building.airQuality2016);
  const air = airRaw == null ? 4 : airRaw;
  const hours = hoursLostScore(building.studentHours || 0);
  const plant = plantScore(building.boilers2016, building.ventilation2016);
  const affected = affectedScore(building.severity || 1, building.students2026 || 0);
  const eui = building.siteEui2023;
  return [
    {
      id: "air",
      name: "Air quality in classrooms",
      emoji: "🍃",
      color: "#0f9f6e",
      tint: "#d8f8e8",
      weightPercent: 40,
      score: air,
      value: building.airQuality2016 || "Not on file",
      detail: "From the BuildBPS campus survey (live ledger)",
      rule: "Good/Adequate→5–4 · Fair→3 · Poor/Deficient/Replace→2",
    },
    {
      id: "hours",
      name: "Pressure on students",
      emoji: "⏱️",
      color: "#ef6a32",
      tint: "#ffe1d2",
      weightPercent: 25,
      score: hours,
      value: hoursLostValue(building.studentHours || 0) + " at risk",
      detail:
        (building.students2026 || 0).toLocaleString("en-US") +
        " students × severity " +
        (building.severity || 1),
      rule: "Bigger campus + worse systems → more pressure (lower score)",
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
          ? "Site EUI " +
            eui +
            (fuse ? " · fused need " + Math.round(fuse.posterior * 100) + "%" : "")
          : "No BERDO EUI on file",
      rule: "Average of boilers + vent · Good→5 … Poor/Deficient/Replace→2 · missing≠penalty",
    },
    {
      id: "students",
      name: "Who feels it",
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
      rule: "Stacked severity on a bigger campus lowers this score",
    },
  ];
}

function liveStarsFromFactors(building, summaryStars) {
  let stars = summaryStars;
  const urgentSystems = [
    building.airQuality2016,
    building.boilers2016,
    building.ventilation2016,
  ].filter(function (label) {
    const key = String(label || "").toLowerCase();
    return key === "deficient" || key === "replace" || key === "poor";
  }).length;
  if (stars <= 2 && urgentSystems < 2 && (building.severity || 1) < 4) stars = 3;
  if (stars === 1 && urgentSystems < 3) stars = 2;
  return stars;
}

function formatMoneyField(value) {
  if (value == null || value === "") return "Not provided";
  return money(value);
}

function conditionIsBad(label) {
  if (!label) return false;
  const key = String(label).toLowerCase().trim();
  return (
    key === "deficient" ||
    key === "replace" ||
    key === "poor" ||
    key === "fair" ||
    key === "moderate"
  );
}

function conditionIsUrgent(label) {
  if (!label) return false;
  const key = String(label).toLowerCase().trim();
  return key === "deficient" || key === "replace" || key === "poor";
}

function tokensOf(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(function (t) {
      return t.length > 2 && ["the", "and", "school", "elementary", "academy"].indexOf(t) === -1;
    });
}

function titleMatchesBuilding(title, building) {
  const titleTokens = tokensOf(title);
  const nameTokens = tokensOf(building.name).concat(tokensOf(building.historicalName));
  if (!titleTokens.length || !nameTokens.length) return false;
  let hits = 0;
  nameTokens.forEach(function (t) {
    if (titleTokens.indexOf(t) !== -1) hits += 1;
  });
  return hits >= Math.min(2, nameTokens.length);
}

function deskItemsForBuilding(building, desk) {
  const lanes = desk && desk.lanes ? desk.lanes : {};
  const order = [
    "collapse",
    "grow",
    "frontier",
    "debt",
    "meter_hold",
    "transition",
    "finished",
  ];
  const out = [];
  const seen = {};
  order.forEach(function (lane) {
    (lanes[lane] || []).forEach(function (item) {
      const id = item.id || item.title || lane;
      if (seen[id]) return;
      const direct =
        item.buildingId === building.id ||
        (item.campusIds || []).indexOf(building.id) !== -1;
      const byName = titleMatchesBuilding(item.title, building);
      if (!direct && !byName) return;
      seen[id] = true;
      out.push(Object.assign({ lane: item.lane || lane }, item));
    });
  });
  return out;
}

function milestonesFromSteps(steps, doneCount) {
  return steps.map(function (step, index) {
    return { name: step, done: index < doneCount };
  });
}

function milestoneProgressForFix(buildingId, fixId, label, stepCount) {
  // Match demo feel: mixed in-flight progress (roughly 25–80%), nudged by urgency.
  const rand = seedRand(buildingId + ":fix:" + fixId);
  const key = String(label || "").toLowerCase().trim();
  let lo = 3;
  let hi = Math.max(4, stepCount - 2);
  if (key === "deficient" || key === "replace") {
    lo = 2;
    hi = Math.max(3, Math.floor(stepCount * 0.45));
  } else if (key === "poor") {
    lo = 2;
    hi = Math.max(3, Math.floor(stepCount * 0.55));
  } else if (key === "soft" || key === "watch" || key === "queued") {
    // Soft / padded packages on healthier campuses stay early–mid.
    lo = 1;
    hi = Math.max(2, Math.floor(stepCount * 0.45));
  } else if (key === "good" || key === "excellent" || key === "adequate") {
    lo = Math.max(2, Math.floor(stepCount * 0.3));
    hi = Math.max(lo + 1, Math.floor(stepCount * 0.6));
  }
  const done = lo + Math.floor(rand() * (hi - lo + 1));
  return Math.max(1, Math.min(stepCount - 1, done));
}

/** Facilities-planner style packages derived from live BuildBPS / BERDO signals. */
var ADAPTIVE_FIX_PLAYBOOK = [
  {
    id: "air-vent",
    priority: 10,
    emoji: "🌬️",
    color: "#3b82f6",
    tint: "#dceaff",
    name: "Classroom ventilation & air-quality upgrade",
    owner: "Public Facilities · BPS Capital Planning",
    steps: [
      "Field survey of air handlers and classrooms",
      "Design and permits",
      "Temporary filtration plan",
      "Unit replacements in priority wings",
      "Controls and sensors",
      "Test and balance",
      "Commissioning",
      "Punch list and closeout",
    ],
    match: function (b) {
      return conditionIsBad(b.airQuality2016) || conditionIsBad(b.ventilation2016);
    },
    label: function (b) {
      return conditionIsUrgent(b.airQuality2016) || conditionIsUrgent(b.ventilation2016)
        ? b.airQuality2016 || b.ventilation2016
        : b.ventilation2016 || b.airQuality2016;
    },
    window: function (b) {
      return conditionIsUrgent(b.airQuality2016) || conditionIsUrgent(b.ventilation2016)
        ? "Near-term air / vent work window"
        : "Scheduled ventilation improvement window";
    },
    why: function (b) {
      return (
        "BuildBPS air " +
        (b.airQuality2016 || "—") +
        " · vent " +
        (b.ventilation2016 || "—")
      );
    },
  },
  {
    id: "boilers",
    priority: 20,
    emoji: "🔥",
    color: "#ef6a32",
    tint: "#ffe1d2",
    name: "Heating plant / boiler replacement",
    owner: "Public Facilities Department",
    steps: [
      "Boiler room assessment",
      "Design and load calc",
      "Equipment procurement",
      "Demolition and abatement",
      "New plant set",
      "Piping and controls",
      "Startup and commissioning",
      "Winter readiness sign-off",
    ],
    match: function (b) {
      return conditionIsBad(b.boilers2016);
    },
    label: function (b) {
      return b.boilers2016;
    },
    window: function (b) {
      return conditionIsUrgent(b.boilers2016)
        ? "Heating-season critical path"
        : "Boiler replacement programming window";
    },
    why: function (b) {
      return "BuildBPS boilers " + (b.boilers2016 || "—");
    },
  },
  {
    id: "envelope",
    priority: 30,
    emoji: "🪟",
    color: "#0ea5a0",
    tint: "#d7f6f3",
    name: "Envelope & window performance package",
    owner: "BPS Capital Planning · Energy",
    steps: [
      "Thermal scan and window survey",
      "Priority classroom selection",
      "Frames and glazing ordered",
      "Classroom wing install",
      "Seal and flash",
      "Air sealing touch-ups",
      "Final inspection",
    ],
    match: function (b) {
      return (
        (b.siteEui2023 != null && b.siteEui2023 >= 100) ||
        conditionIsUrgent(b.condition2015)
      );
    },
    label: function (b) {
      return b.condition2015 || "high EUI";
    },
    window: function () {
      return "Envelope / energy performance window";
    },
    why: function (b) {
      return (
        "Site EUI " +
        (b.siteEui2023 != null ? b.siteEui2023 : "n/a") +
        " · condition " +
        (b.condition2015 || "—")
      );
    },
  },
  {
    id: "roof",
    priority: 40,
    emoji: "🏠",
    color: "#ef6a32",
    tint: "#ffe1d2",
    name: "Roof membrane replacement",
    owner: "Public Facilities · Roofing program",
    steps: [
      "Roof core samples and moisture scan",
      "Design and safety plan",
      "Tear-off",
      "Deck repairs",
      "New membrane and flashings",
      "Drainage check",
      "Final inspection",
    ],
    match: function (b) {
      return (b.severity || 0) >= 4 || conditionIsUrgent(b.condition2015);
    },
    label: function (b) {
      return b.condition2015 || "severity " + b.severity;
    },
    window: function () {
      return "Roofing season capital window";
    },
    why: function (b) {
      return (
        "Severity " +
        (b.severity || 1) +
        " · overall condition " +
        (b.condition2015 || "—")
      );
    },
  },
  {
    id: "access",
    priority: 50,
    soft: true,
    emoji: "♿",
    color: "#7c5cfc",
    tint: "#e6e0ff",
    name: "Accessibility & entry upgrades",
    owner: "BPS Capital Planning",
    steps: [
      "ADA path survey",
      "Entry and door operators",
      "Restroom stalls",
      "Signage and wayfinding",
      "Inspection",
    ],
    match: function (b) {
      return (b.students2026 || 0) >= 200;
    },
    label: function () {
      return "adequate";
    },
    window: function () {
      return "Access improvement window";
    },
    why: function (b) {
      return (
        (b.students2026 || 0).toLocaleString("en-US") +
        " students on campus · keep paths and entries usable during capital work"
      );
    },
  },
  {
    id: "outdoor",
    priority: 60,
    soft: true,
    emoji: "🛝",
    color: "#12a36a",
    tint: "#d8f8e8",
    name: "Outdoor / playground refresh",
    owner: "BPS Capital Planning · Recreation",
    steps: [
      "Site walk and safety check",
      "Priority equipment list",
      "Surfacing patch plan",
      "Install shade or seating",
      "Safety inspection",
      "Reopen yard",
    ],
    match: function (b) {
      return /k|elem|primary|early|k-8/i.test(String(b.grades || b.name || ""));
    },
    label: function () {
      return "adequate";
    },
    window: function () {
      return "Summer / outdoor window";
    },
    why: function (b) {
      return (
        "Keep outdoor spaces usable for " +
        (b.students2026 || 0).toLocaleString("en-US") +
        " students while indoor capital work is programmed"
      );
    },
  },
  {
    id: "interior",
    priority: 70,
    soft: true,
    emoji: "📚",
    color: "#7c5cfc",
    tint: "#e6e0ff",
    name: "Learning-space comfort refresh",
    owner: "BPS Facilities operations",
    steps: [
      "Classroom walkthrough",
      "Lighting and finishes punch list",
      "Furniture / nook upgrades",
      "Quiet corners fitted",
      "Teacher walkthrough",
      "Closeout",
    ],
    match: function (b) {
      return (b.students2026 || 0) >= 150;
    },
    label: function () {
      return "adequate";
    },
    window: function () {
      return "Interior refresh window";
    },
    why: function (b) {
      return (
        "Smaller comfort upgrades parents can see while larger plant work is sequenced for " +
        (b.neighborhood || "this neighborhood")
      );
    },
  },
  {
    id: "preventive",
    priority: 90,
    soft: true,
    emoji: "🛠️",
    color: "#12a36a",
    tint: "#d8f8e8",
    name: "Preventive systems tune-up",
    owner: "BPS Facilities operations",
    steps: [
      "Systems walkthrough",
      "Filter and coil service",
      "Controls calibration",
      "Minor repairs",
      "Seasonal readiness sign-off",
    ],
    match: function () {
      return true;
    },
    label: function () {
      return "good";
    },
    window: function () {
      return "Ongoing operations window";
    },
    why: function (b) {
      return (
        "Keep " +
        (b.name || "this campus") +
        " healthy while larger capital decisions mature"
      );
    },
  },
];

/** Honest programming stages for live adaptive packages — not fake construction. */
var ADAPTIVE_PROGRAMMING_STEPS = [
  "Facility signal confirmed",
  "Package drafted for capital desk",
  "Sequencing / funding path identified",
  "Ready for design or procurement",
  "Awaiting board / budget window",
];

function programmingDoneForLabel(label, stepCount) {
  const key = String(label || "").toLowerCase().trim();
  if (key === "deficient" || key === "replace") return Math.min(3, stepCount - 1);
  if (key === "poor") return Math.min(2, stepCount - 1);
  if (key === "fair" || key === "moderate") return Math.min(2, stepCount - 1);
  if (key === "soft" || key === "watch" || key === "queued") return 1;
  return 1;
}

function deskItemToProject(item, index) {
  const palette = PROJECT_PALETTE[index % PROJECT_PALETTE.length];
  const from = item.moneyFrom || 0;
  const to = item.moneyTo || 0;
  const fields = [
    { label: "Capital desk lane", value: item.lane || "Not provided" },
    { label: "Evidence", value: item.ask || item.subtitle || "Ledger-backed capital signal" },
    { label: "Money from", value: formatMoneyField(item.moneyFrom) },
    { label: "Money to", value: formatMoneyField(item.moneyTo) },
    {
      label: "Delta",
      value: item.deltaPct == null ? "Not provided" : item.deltaPct + "%",
    },
  ];
  let percent = 35;
  let formula = "No completion fields were returned, so a mid-flight estimate is shown.";
  let mode = "estimated";
  if (item.lane === "collapse" && from > 0) {
    percent = clampPercent(100 - Math.abs(item.deltaPct || 90));
    formula =
      "100 − |" +
      (item.deltaPct == null ? "90 (default)" : item.deltaPct) +
      "| = " +
      percent +
      "%";
  } else if (item.lane === "grow" && to > 0) {
    percent = clampPercent(Math.min(85, 20 + to / 5000000));
    formula = "min(85, 20 + money-to ÷ 5,000,000) = " + percent + "%";
  } else if (item.lane === "finished") {
    percent = 92;
    formula = "Finished / vanished lane → late closeout (~92%)";
  } else if (item.lane === "frontier") {
    percent = 22;
    formula = "Frontier shortlist → early programming (~22%)";
  } else {
    percent = clampPercent(28 + (index % 3) * 12);
    formula = "Desk signal without completion fields → " + percent + "% programming estimate";
  }
  // Live desk cards keep ledger people/windows only — no invented vendors or
  // fake construction checklists. Percent is an estimate from desk fields.
  return {
    name: item.title,
    blurb: item.ask || item.subtitle || "On the district capital desk for this campus",
    percent: percent,
    progressHint: "Estimated from capital-desk fields — not a field report",
    progressLabel: "estimated",
    ownerLabel: "Owner desk",
    windowLabel: "Window",
    contractor: item.who || "BPS Capital / PFD",
    contractorEmail: firstEmail(item.contractorEmail, item.whoEmail, item.contactEmail, item.email),
    boardMember: item.window || "Public capital window",
    boardEmail: firstEmail(item.boardEmail, item.windowEmail, item.memberEmail),
    emoji: palette.emoji,
    color: palette.color,
    tint: palette.tint,
    liveSource: {
      mode: mode,
      formula: formula,
      fields: fields,
    },
  };
}

function adaptiveProjectsForBuilding(building, fuse, options) {
  const opts = options || {};
  const hard = ADAPTIVE_FIX_PLAYBOOK.filter(function (row) {
    return !row.soft && row.match(building);
  }).sort(function (a, b) {
    return a.priority - b.priority;
  });
  const soft = ADAPTIVE_FIX_PLAYBOOK.filter(function (row) {
    return row.soft && row.match(building);
  }).sort(function (a, b) {
    return a.priority - b.priority;
  });
  // No hard plant/condition work → empty list so the Site Council CTA shows,
  // unless a desk item already exists and we only need soft fillers.
  if (!hard.length && !opts.allowSoftOnly) {
    return [];
  }
  const picks = hard.slice();
  soft.forEach(function (row) {
    if (picks.length >= 4) return;
    if (picks.indexOf(row) !== -1) return;
    picks.push(row);
  });
  if (opts.padSoft) {
    ADAPTIVE_FIX_PLAYBOOK.filter(function (row) {
      return row.soft;
    }).forEach(function (row) {
      if (picks.length >= 4) return;
      if (picks.indexOf(row) !== -1) return;
      picks.push(row);
    });
  }
  return picks.slice(0, 4).map(function (row, index) {
    const trulyMatched = row.match(building);
    const label = row.soft
      ? trulyMatched
        ? "soft"
        : "watch"
      : trulyMatched
        ? row.label(building)
        : "watch";
    const steps = ADAPTIVE_PROGRAMMING_STEPS;
    const doneCount = programmingDoneForLabel(label, steps.length);
    const fused =
      fuse && fuse.posterior != null
        ? " · fused need " + Math.round(fuse.posterior * 100) + "%"
        : "";
    const why = trulyMatched
      ? row.why(building) + fused
      : "Readiness watchlist for " +
        (building.name || "this campus") +
        " — queued behind higher-need buildings" +
        fused;
    const windowText = row.window(building);
    return {
      name: row.name,
      blurb: why,
      // Real program owners / windows only — never invent people or vendors.
      ownerLabel: "Program desk",
      windowLabel: "Timing window",
      contractor: row.owner,
      contractorEmail: null,
      boardMember: windowText,
      boardEmail: null,
      progressHint: "Programming estimate from facility signals — not construction %",
      progressLabel: "programming",
      emoji: row.emoji,
      color: row.color,
      tint: row.tint,
      milestones: milestonesFromSteps(steps, doneCount),
      liveSource: {
        mode: "adaptive",
        formula:
          doneCount +
          " of " +
          steps.length +
          " programming stages (from BuildBPS / energy signals)",
        fields: [
          { label: "Why this package", value: why },
          { label: "Program desk", value: row.owner },
          { label: "Timing window", value: windowText },
          {
            label: "Students",
            value: (building.students2026 || 0).toLocaleString("en-US"),
          },
          {
            label: "Neighborhood",
            value: building.neighborhood || "Boston",
          },
        ],
      },
      _sort: index,
    };
  });
}

function enrichDeskProject(project, building) {
  // Preserve ledger who/window/emails. Do not swap in demo contractors.
  const fields = (project.liveSource && project.liveSource.fields
    ? project.liveSource.fields.slice()
    : []
  ).concat([
    {
      label: "Neighborhood",
      value: building.neighborhood || "Boston",
    },
  ]);
  return Object.assign({}, project, {
    blurb:
      project.blurb ||
      "On the district capital desk for this campus",
    ownerLabel: project.ownerLabel || "Owner desk",
    windowLabel: project.windowLabel || "Window",
    progressHint:
      project.progressHint ||
      "Estimated from capital-desk fields — not a field report",
    contractorEmail: isRealEmail(project.contractorEmail)
      ? project.contractorEmail
      : null,
    boardEmail: isRealEmail(project.boardEmail) ? project.boardEmail : null,
    liveSource: Object.assign({}, project.liveSource || {}, {
      fields: fields,
    }),
  });
}

function projectsForBuilding(building, desk, fuse) {
  const deskItems = deskItemsForBuilding(building, desk);
  const fromDesk = deskItems.slice(0, 2).map(function (item, index) {
    return enrichDeskProject(deskItemToProject(item, index), building);
  });
  const hasDesk = fromDesk.length > 0;
  const adaptive = adaptiveProjectsForBuilding(building, fuse, {
    allowSoftOnly: hasDesk,
    padSoft: hasDesk,
  });
  if (!hasDesk && !adaptive.length) {
    return [];
  }
  const used = {};
  const merged = [];
  fromDesk.concat(adaptive).forEach(function (project) {
    const key = String(project.name || "").toLowerCase();
    if (used[key]) return;
    used[key] = true;
    merged.push(project);
  });
  if (hasDesk && merged.length < 4) {
    const softPad = adaptiveProjectsForBuilding(building, fuse, {
      allowSoftOnly: true,
      padSoft: true,
    });
    softPad.forEach(function (project) {
      if (merged.length >= 4) return;
      const key = String(project.name || "").toLowerCase();
      if (used[key]) return;
      used[key] = true;
      merged.push(project);
    });
  }
  return merged.slice(0, 4);
}

var ADAPTIVE_VOTE_PLAYBOOK = [
  {
    id: "filters",
    name: "Classroom air filters & CO₂ monitors",
    emoji: "🍃",
    color: "#0f9f6e",
    tint: "#d8f8e8",
    cost: 24000,
    match: function (b) {
      return conditionIsBad(b.airQuality2016) || conditionIsBad(b.ventilation2016);
    },
  },
  {
    id: "shade",
    name: "Playground shade sails",
    emoji: "⛱️",
    color: "#12a36a",
    tint: "#d8f8e8",
    cost: 28000,
    match: function (b) {
      return /k|elem|primary/i.test(String(b.grades || b.name || ""));
    },
  },
  {
    id: "garden",
    name: "School garden beds",
    emoji: "🌱",
    color: "#12a36a",
    tint: "#d8f8e8",
    cost: 12000,
    match: function (b) {
      return /k|elem|primary|k-8/i.test(String(b.grades || ""));
    },
  },
  {
    id: "nook",
    name: "Library reading nook",
    emoji: "📚",
    color: "#7c5cfc",
    tint: "#e6e0ff",
    cost: 18500,
    match: function () {
      return true;
    },
  },
  {
    id: "sound",
    name: "Cafeteria quiet panels",
    emoji: "🍽️",
    color: "#ef6a32",
    tint: "#ffe1d2",
    cost: 42000,
    match: function (b) {
      return (b.students2026 || 0) >= 300;
    },
  },
  {
    id: "lights",
    name: "Walkway lights and bike racks",
    emoji: "🚲",
    color: "#3b82f6",
    tint: "#dceaff",
    cost: 15000,
    match: function () {
      return true;
    },
  },
  {
    id: "kits",
    name: "Science starter kits",
    emoji: "🔬",
    color: "#f43f7a",
    tint: "#ffe0ea",
    cost: 22400,
    match: function (b) {
      return /6|7|8|9|10|11|12|high|latin|academy/i.test(
        String(b.grades || b.name || ""),
      );
    },
  },
  {
    id: "music",
    name: "Practice-room sound doors",
    emoji: "🎵",
    color: "#7c5cfc",
    tint: "#e6e0ff",
    cost: 26000,
    match: function (b) {
      return /6|7|8|9|10|11|12|k-8|high/i.test(String(b.grades || ""));
    },
  },
  {
    id: "cooling",
    name: "Portable cooling for hot classrooms",
    emoji: "❄️",
    color: "#3b82f6",
    tint: "#dceaff",
    cost: 31000,
    match: function (b) {
      return (b.siteEui2023 != null && b.siteEui2023 >= 90) || (b.severity || 0) >= 3;
    },
  },
];

function adaptiveSurplusVotes(building, desk) {
  const amountBase =
    desk && desk.stats && desk.stats.unnamedTotal
      ? desk.stats.unnamedTotal
      : 664650000;
  const students = building.students2026 || 200;
  const slice = Math.max(
    45000,
    Math.round((amountBase * 0.00012 * students) / 400),
  );
  const rand = seedRand(building.id + ":surplus");
  const matched = ADAPTIVE_VOTE_PLAYBOOK.filter(function (row) {
    return row.match(building);
  });
  const pool = matched.length ? matched.slice() : ADAPTIVE_VOTE_PLAYBOOK.slice();
  // Stable shuffle
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const choices = pool.slice(0, 5).map(function (row) {
    // Suggested package costs only — no fabricated prior vote tallies.
    const wobble = Math.floor(rand() * 7) * 500;
    return {
      id: row.id + "-" + building.id,
      name: row.name,
      cost: row.cost + wobble,
      emoji: row.emoji,
      color: row.color,
      tint: row.tint,
      votes: {
        student: 0,
        parent: 0,
        staff: 0,
      },
    };
  });
  return { amount: slice, choices: choices };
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
  const severe = buildings
    .filter(function (b) {
      return (b.severity || 0) >= 3 && (b.students2026 || 0) > 0;
    })
    .sort(function (a, b) {
      return b.studentHours - a.studentHours;
    });
  return severe[0] || buildings[0];
}

function applyLiveSchool(building, fuse, desk) {
  scoreFactors = buildScoreFactors(building, fuse);
  const summary = healthSummary();
  const liveStars = liveStarsFromFactors(building, summary.stars);
  // Keep scoreFactors in sync with the hero stars parents see.
  if (liveStars !== summary.stars) {
    const scale = liveStars / Math.max(1, summary.stars);
    scoreFactors = scoreFactors.map(function (factor) {
      const next = Object.assign({}, factor);
      next.score = Math.max(
        1,
        Math.min(5, Math.round(factor.score * scale)),
      );
      return next;
    });
  }
  school = {
    id: building.id,
    district: "Boston Public Schools",
    name: building.name,
    grades:
      (building.grades ? "Grades " + building.grades : "Grades n/a") +
      " · " +
      (building.neighborhood || "Boston") +
      " · " +
      (building.students2026 || 0).toLocaleString("en-US") +
      " students",
    label: healthLabel(liveStars),
    score: liveStars,
    outOf: 5,
    emoji: healthEmoji(liveStars),
    committeeName: schoolCommitteeName(building.name),
    email: building.email || schoolSuggestionEmail(building),
    note:
      "Live Boston data for " +
      building.name +
      ". Health uses BuildBPS / enrollment signals (same as the map pin). Proposed fixes name real program desks only — no invented contractors. Surplus votes start empty" +
      (fuse ? ". Fused need " + Math.round(fuse.posterior * 100) + "%" : "") +
      ".",
  };
  projects = projectsForBuilding(building, desk, fuse).map(projectWithPercent);
  const surplus = adaptiveSurplusVotes(building, desk);
  SURPLUS_AMOUNT = surplus.amount;
  surplusChoices = surplus.choices;
  VOTE_KEY = "k12-connect-surplus-vote:" + building.id;
  usingLive = true;
  ballot = loadBallot();
}

async function fetchLiveData() {
  const [buildingsRes, deskRes] = await Promise.all([
    fetch(apiUrl("/api/buildings")),
    fetch(apiUrl("/api/desk")),
  ]);
  if (!buildingsRes.ok) throw new Error("buildings " + buildingsRes.status);
  if (!deskRes.ok) throw new Error("desk " + deskRes.status);
  const buildingsJson = await buildingsRes.json();
  const desk = await deskRes.json();
  const roster = (buildingsJson.buildings || []).filter(function (building) {
    return (building.students2026 || 0) > 0;
  });
  if (!roster.length) throw new Error("No buildings returned");
  const selected = pickDefaultSchool(roster, desk);
  let fuse = null;
  try {
    const fuseRes = await fetch(
      apiUrl("/api/fuse?buildingId=" + encodeURIComponent(selected.id)),
    );
    if (fuseRes.ok) fuse = await fuseRes.json();
  } catch (error) {
    fuse = null;
  }
  return { roster: roster, desk: desk, selected: selected, fuse: fuse };
}

async function turnOnLiveData() {
  const request = (liveRequest += 1);
  setStatus("Loading live data…", null);
  try {
    const live = await fetchLiveData();
    if (request !== liveRequest) return;
    const toggle = document.getElementById("live-toggle");
    if (toggle && !toggle.checked) return;
    liveRoster = live.roster;
    liveDesk = live.desk;
    applyLiveSchool(live.selected, live.fuse, live.desk);
    closeOpenSheets();
    renderAll();
    setStatus("Showing real data", "is-live");
  } catch (error) {
    if (request !== liveRequest) return;
    applyDemoData();
    closeOpenSheets();
    renderAll();
    setStatus("Live data unavailable, showing demo data", "is-error");
  }
}

function turnOffLiveData() {
  liveRequest += 1;
  applyDemoData();
  closeOpenSheets();
  renderAll();
  setStatus("Showing demo data", null);
}

function onLiveToggleChange(event) {
  const on = !!event.target.checked;
  syncLiveToggle(on);
  saveLivePreference(on);
  if (on) turnOnLiveData();
  else turnOffLiveData();
}

function boot() {
  try {
    wireDialogs();
    applyDemoData();
    renderAll();
  } catch (error) {
    console.error("Dashboard failed to start:", error);
    try {
      var note = document.getElementById("note");
      if (note) {
        note.textContent = "Demo data could not be loaded for this school. Showing the default prototype campus when possible. " + (error && error.message ? error.message : "");
      }
    } catch (e2) {}
  }

  const toggle = document.getElementById("live-toggle");
  const preferLive = readLivePreference();
  syncLiveToggle(preferLive);
  toggle.addEventListener("change", onLiveToggleChange);

  if (preferLive) turnOnLiveData();
  else setStatus("", null);
}

boot();
