(function () {
  const FILTERS = [
    ["all", "Full desk"],
    ["collapse", "Collapses"],
    ["grow", "Grows"],
    ["debt", "Promise debt"],
    ["meter_hold", "Meter HOLDs"],
    ["transition", "Transitions"],
    ["district", "District"],
    ["building", "Buildings"],
  ];

  const root = document.getElementById("desk-root");
  let data = null;
  let filter = "all";
  let selectedId = "";

  function money(n) {
    if (n >= 1_000_000_000) return "$" + (n / 1_000_000_000).toFixed(2) + "B";
    if (n >= 1_000_000) {
      const m = Math.round((n / 1_000_000) * 100) / 100;
      return "$" + (Number.isInteger(m) ? m.toFixed(0) : m.toFixed(2).replace(/0$/, "")) + "M";
    }
    if (n >= 1000) return "$" + Math.round(n / 1000) + "k";
    return "$" + n.toLocaleString("en-US");
  }

  function num(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function lensWord(state) {
    if (state === "gap") return "Gap";
    if (state === "check") return "Check";
    return "Holds";
  }

  function kindLabel(kind) {
    if (kind === "trap") return "Meter hold";
    if (kind === "district") return "District";
    if (kind === "lane") return "Lane";
    return "Building";
  }

  function laneLabel(lane) {
    return lane ? lane.replace(/_/g, " ") : "";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function visible() {
    return data.briefs.filter(function (b) {
      if (filter === "all") return true;
      if (
        filter === "collapse" ||
        filter === "grow" ||
        filter === "debt" ||
        filter === "meter_hold" ||
        filter === "transition"
      ) {
        return b.lane === filter || (b.id && b.id.indexOf(filter + "-") === 0);
      }
      return b.kind === filter;
    });
  }

  function selectedBrief(list) {
    return (
      list.find(function (c) { return c.id === selectedId; }) ||
      data.briefs.find(function (c) { return c.id === selectedId; }) ||
      list[0] ||
      null
    );
  }

  function briefText(product, item) {
    return [
      product.name + " — capital desk memo",
      "Checked: " + product.builtOn,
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
      "Students: " + num(item.students),
      item.lowIncomePct != null ? "Low-income share: " + item.lowIncomePct + "%" : null,
      item.studentHours > 0 ? "Student-hours: " + num(item.studentHours) : null,
      "Window: " + item.window,
      "",
      "PROMISE",
      "[" + lensWord(item.promise.state) + "] " + item.promise.body,
      "",
      "KIDS",
      "[" + lensWord(item.kids.state) + "] " + item.kids.body,
      "",
      "METER",
      "[" + lensWord(item.meter.state) + "] " + item.meter.body,
      "",
      "COMPUTED FROM",
      (item.computedFrom || []).join(", "),
      "",
      "SOURCES",
    ]
      .concat(
        (item.sources || []).map(function (s) {
          return s.href ? "- " + s.label + ": " + s.detail + " (" + s.href + ")" : "- " + s.label + ": " + s.detail;
        }),
      )
      .concat(["", product.close])
      .filter(function (line) { return line != null; })
      .join("\n");
  }

  function chip(text, extra) {
    return el("span", "chip" + (extra ? " " + extra : ""), text);
  }

  function render() {
    const page = root.parentElement;
    page.querySelectorAll(".k12-hero, .desk-layout").forEach(function (n) { n.remove(); });
    root.hidden = true;

    const product = data.product;
    const d = product.district;
    const list = visible();
    const selected = selectedBrief(list);

    const hero = el("header", "k12-hero");
    hero.append(
      el("p", "eyebrow", "District capital desk"),
      el("h1", null, product.name),
      el("p", null, product.line),
      el("p", "muted", "warehouse " + (product.warehouseVersion || "—") + " · " + product.builtOn),
    );
    const stats = el("div", "stat-grid");
    [
      ["Unnamed promise", money(d.unnamedTotal), d.eventMapPresent ? "still on event map" : "missing from event map — must name schools"],
      ["Collapse signals", String(d.collapses ?? "—"), (d.grows ?? "—") + " grows · " + (d.frontierSize ?? "—") + " on Pareto frontier"],
      ["Kids on roster", num(d.students), (d.buildings ?? "—") + " buildings · pressure by neighborhood"],
      ["Meter HOLDs", String(d.meterHolds ?? "—"), "median EUI " + d.medianEui + " · map before you chart"],
    ].forEach(function (row) {
      const card = el("div", "stat");
      card.append(el("p", "eyebrow", row[0]), el("strong", null, row[1]), el("span", null, row[2]));
      stats.append(card);
    });
    hero.append(stats);

    const layout = el("main", "desk-layout");
    const left = el("section");
    const filters = el("div", "filters");
    FILTERS.forEach(function (pair) {
      const button = el("button", "k12-pill", pair[1]);
      button.type = "button";
      if (filter === pair[0]) button.setAttribute("data-active", "true");
      button.addEventListener("click", function () {
        filter = pair[0];
        render();
      });
      filters.append(button);
    });
    const ul = el("ul", "brief-list");
    list.forEach(function (item) {
      const li = el("li");
      const button = el("button", "k12-card brief-card" + (item.id === (selected && selected.id) ? " is-active" : ""));
      button.type = "button";
      const top = el("div", "brief-top");
      const copy = el("div");
      const chips = el("div", "chip-row");
      chips.append(chip(kindLabel(item.kind)));
      if (item.lane) chips.append(chip(laneLabel(item.lane), "soft"));
      if (item.pin) chips.append(chip("Desk pin", "accent"));
      copy.append(chips, el("p", "brief-title", item.title), el("p", "muted", item.kicker));
      const kids = el("div", "kids", num(item.students) + " kids");
      if (item.studentHours > 0) kids.append(document.createElement("br"), document.createTextNode(num(item.studentHours) + " hrs"));
      top.append(copy, kids);
      const lenses = el("div", "lens-row");
      ["promise", "kids", "meter"].forEach(function (key, i) {
        const label = ["Promise", "Kids", "Meter"][i];
        const state = item[key].state;
        lenses.append(el("span", "mini " + state, label + ": " + lensWord(state)));
      });
      button.append(top, lenses);
      button.addEventListener("click", function () {
        selectedId = item.id;
        render();
      });
      li.append(button);
      ul.append(li);
    });

    const sides = el("div", "sides");
    sides.append(sidePanel("Neighborhood pressure", data.board.neighborhoods.slice(0, 6), function (n, i) {
      return row((i + 1) + ". " + n.neighborhood, num(n.students) + " · p" + n.pressure);
    }));
    sides.append(sidePanel("Collapse board", data.board.collapses, function (c) {
      const button = el("button", null, c.title);
      button.type = "button";
      button.addEventListener("click", function () {
        selectedId = c.id;
        render();
      });
      return row(button, c.deltaPct != null ? c.deltaPct + "%" : "—");
    }));
    sides.append(sidePanel("Queue priority", data.board.queueTop, function (q, i) {
      const button = el("button", null, (i + 1) + ". " + q.title);
      button.type = "button";
      button.addEventListener("click", function () {
        selectedId = q.id;
        render();
      });
      return row(button, String(q.priority));
    }));
    left.append(filters, ul, sides);

    const right = el("section", "k12-card detail");
    if (selected) {
      const head = el("div", "detail-head");
      const intro = el("div");
      const chips = el("div", "chip-row");
      chips.append(chip(kindLabel(selected.kind)));
      if (selected.lane) chips.append(chip(laneLabel(selected.lane), "soft"));
      intro.append(chips, el("h2", null, selected.title), el("p", "muted", selected.kicker));
      const copy = el("button", "k12-pill", "Copy brief");
      copy.type = "button";
      copy.setAttribute("data-active", "true");
      copy.addEventListener("click", function () {
        navigator.clipboard.writeText(briefText(product, selected)).then(function () {
          copy.textContent = "Copied";
          setTimeout(function () { copy.textContent = "Copy brief"; }, 1800);
        }).catch(function () {
          copy.textContent = "Copy blocked";
        });
      });
      head.append(intro, copy);
      right.append(head, el("p", "summary", selected.summary));

      const panels = el("div", "lens-panels");
      [selected.promise, selected.kids, selected.meter].forEach(function (lens) {
        const card = el("div", "lens " + lens.state);
        const titleRow = el("div", "brief-top");
        titleRow.append(el("h3", null, lens.title), el("span", "eyebrow", lensWord(lens.state)));
        card.append(titleRow, el("p", null, lens.body));
        panels.append(card);
      });
      const ask = el("div", "ask-grid");
      const askCol = el("div");
      askCol.append(el("p", "eyebrow", "Ask"), el("p", null, selected.ask));
      const who = el("div");
      who.append(
        el("p", "eyebrow", "Who can still answer"),
        el("p", null, selected.who),
        el("p", "muted", selected.whoDetail),
        el("p", "muted", "Window: " + selected.window),
      );
      ask.append(askCol, who);
      const metrics = el("div", "metric-row");
      [
        ["Students", num(selected.students)],
        ["Student-hours", selected.studentHours > 0 ? num(selected.studentHours) : "—"],
        ["Low-income", selected.lowIncomePct != null ? selected.lowIncomePct + "%" : "—"],
      ].forEach(function (m) {
        const box = el("div", "metric");
        box.append(el("p", "eyebrow", m[0]), el("strong", null, m[1]));
        metrics.append(box);
      });
      const sources = el("div", "sources");
      sources.append(
        el("p", "eyebrow", "Sources · computed from"),
        el("p", "muted", (selected.computedFrom || []).join(" · ")),
      );
      const ulSources = el("ul");
      (selected.sources || []).forEach(function (source) {
        const li = el("li");
        li.append(el("strong", null, source.label + ". "), document.createTextNode(source.detail + " "));
        if (source.href) {
          const a = el("a", null, "Open");
          a.href = source.href;
          a.target = "_blank";
          a.rel = "noreferrer";
          li.append(a);
        }
        ulSources.append(li);
      });
      sources.append(ulSources);
      right.append(panels, ask, metrics, sources, el("p", "close-line", product.close));
    }

    layout.append(left, right);
    page.append(hero, layout);
  }

  function row(left, rightText) {
    const li = el("li");
    if (typeof left === "string") li.append(el("span", null, left));
    else li.append(left);
    li.append(el("span", null, rightText));
    return li;
  }

  function sidePanel(title, items, map) {
    const card = el("div", "k12-card side");
    card.append(el("p", "eyebrow", title));
    const ol = el("ol");
    items.forEach(function (item, i) { ol.append(map(item, i)); });
    card.append(ol);
    return card;
  }

  fetch("../data/briefs.json")
    .then(function (r) {
      if (!r.ok) throw new Error("briefs " + r.status);
      return r.json();
    })
    .then(function (json) {
      data = json;
      selectedId =
        (json.briefs.find(function (b) { return b.id === "district-desk"; }) || {}).id ||
        (json.briefs.find(function (b) { return b.pin; }) || {}).id ||
        (json.briefs[0] && json.briefs[0].id) ||
        "";
      render();
    })
    .catch(function (error) {
      root.className = "k12-card desk-status error";
      root.textContent = "Could not load the capital desk. " + (error && error.message ? error.message : "");
    });
})();
