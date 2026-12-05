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

renderHero(school);
renderProjects(projects);
renderNote(school.note);
