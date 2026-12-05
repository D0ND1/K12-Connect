/* Map landing page — Roland full-bleed map (not embedded in school health). */
var searchTimer = null;
var map = null;
var useLeaflet = false;
var pinLayer = null;
var outlineLayer = null;
var haloLayer = null;
var markersById = {};
var state = { districtId: "", schoolId: "", query: "" };
var MAP_VIEW_KEY = "k12-map-view";
var liveMapSchools = null;
var liveMapLoading = false;

function schoolRoster() {
  return liveMapSchools && liveMapSchools.length ? liveMapSchools : DEMO_SCHOOLS;
}

function findSchool(id) {
  var list = schoolRoster();
  for (var i = 0; i < list.length; i += 1) {
    if (list[i].id === id) return list[i];
  }
  return typeof findDemoSchool === "function" ? findDemoSchool(id) : null;
}

function initialsFor(name) {
  var parts = String(name || "")
    .replace(/\([^)]*\)/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  var out = "";
  for (var i = 0; i < parts.length && out.length < 3; i += 1) {
    var ch = parts[i].charAt(0);
    if (/[A-Za-z]/.test(ch)) out += ch.toUpperCase();
  }
  return out || "?";
}

function buildingToMapSchool(b) {
  var health = b.health || {};
  var stars = Number(health.stars) || 3;
  var street = String(b.address || "")
    .split(",")[0]
    .trim();
  return {
    id: b.id,
    enrollment: Number(b.students2026) || 0,
    name: b.name,
    districtId: "boston",
    district: "Boston Public Schools",
    grades: b.grades || b.neighborhood || "",
    address: street || b.neighborhood || b.id,
    initials: initialsFor(b.name),
    lon: Number(b.lon),
    lat: Number(b.lat),
    emoji: health.emoji || "😐",
    score: stars,
    outOf: 5,
    label: health.label || "Needs attention",
    live: true,
  };
}

async function loadLiveMapSchools() {
  if (liveMapLoading) return;
  liveMapLoading = true;
  try {
    var res = await fetch(apiUrl("/api/buildings"));
    if (!res.ok) throw new Error("buildings " + res.status);
    var json = await res.json();
    liveMapSchools = (json.buildings || [])
      .filter(function (b) {
        return b.lat != null && b.lon != null && (b.students2026 || 0) > 0;
      })
      .map(buildingToMapSchool);
    // Boston product: live roster is BPS — select that district and frame the city.
    state.districtId = "boston";
    if ($("district-select")) $("district-select").value = "boston";
    fillDistrictSelect();
    if ($("data-status")) {
      $("data-status").textContent =
        "Showing " + liveMapSchools.length + " Boston schools · same health score as Open school.";
    }
    var bar = $("status-bar");
    if (bar) bar.classList.remove("is-error");
    refresh({ fit: true });
  } catch (err) {
    liveMapSchools = null;
    if ($("data-status")) {
      $("data-status").textContent =
        "Live map failed — showing demo pins. Open a school for live health.";
    }
    var barErr = $("status-bar");
    if (barErr) barErr.classList.add("is-error");
    refresh({ fit: true });
  } finally {
    liveMapLoading = false;
  }
}

function persistMapState() {
  try {
    sessionStorage.setItem(MAP_VIEW_KEY, JSON.stringify({
      districtId: state.districtId || "",
      schoolId: state.schoolId || "",
      query: state.query || ""
    }));
  } catch (e) {}
}

function restoreMapState() {
  try {
    var raw = sessionStorage.getItem(MAP_VIEW_KEY);
    if (!raw) return;
    var saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return;
    state.districtId = saved.districtId || "";
    state.schoolId = saved.schoolId || "";
    state.query = saved.query || "";
  } catch (e) {}
}

function applyRestoredControls() {
  if ($("district-select")) $("district-select").value = state.districtId || "";
  if ($("school-search")) $("school-search").value = state.query || "";
  if ($("school-select") && state.schoolId) $("school-select").value = state.schoolId;
}

function $(id) { return document.getElementById(id); }

function faceColor(id) {
  var colors = ["#ffe58a", "#ffd0e2", "#d8f8e8", "#dceaff", "#e6e0ff", "#ffe1d2"];
  var n = 0;
  for (var i = 0; i < id.length; i += 1) n += id.charCodeAt(i);
  return colors[n % colors.length];
}


function enrollmentRange() {
  var min = Infinity, max = 0;
  schoolRoster().forEach(function (s) {
    var n = Number(s.enrollment) || 0;
    if (n < min) min = n;
    if (n > max) max = n;
  });
  if (!isFinite(min)) min = 0;
  return { min: min, max: max || 1 };
}

function pinSize(school) {
  var range = enrollmentRange();
  var n = Number(school.enrollment) || range.min;
  var t = (n - range.min) / (range.max - range.min || 1);
  if (t < 0) t = 0;
  if (t > 1) t = 1;
  return Math.round(22 + t * 18); // 22px to 40px
}

function visibleSchools() {
  var list = schoolRoster().slice();
  if (state.districtId) {
    list = list.filter(function (s) { return s.districtId === state.districtId; });
  }
  var q = (state.query || "").trim().toLowerCase();
  if (q) {
    list = list.filter(function (s) { return s.name.toLowerCase().indexOf(q) !== -1; });
  }
  return list;
}

function visibleDistrictIds(schools) {
  var ids = [];
  schools.forEach(function (s) {
    if (ids.indexOf(s.districtId) === -1) ids.push(s.districtId);
  });
  return ids;
}

function fillDistrictSelect() {
  var sel = $("district-select");
  var current = state.districtId;
  sel.innerHTML = "";
  var all = document.createElement("option");
  all.value = "";
  all.textContent = "All districts";
  sel.appendChild(all);
  var districts = DEMO_DISTRICTS;
  if (liveMapSchools && liveMapSchools.length) {
    // Live BPS only — don't offer empty demo districts that hide every pin.
    districts = DEMO_DISTRICTS.filter(function (d) {
      return liveMapSchools.some(function (s) {
        return s.districtId === d.id;
      });
    });
  }
  districts.forEach(function (d) {
    var opt = document.createElement("option");
    opt.value = d.id;
    opt.textContent = d.name;
    sel.appendChild(opt);
  });
  if (current && districts.some(function (d) { return d.id === current; })) {
    sel.value = current;
  } else {
    sel.value = "";
    state.districtId = "";
  }
}

function schoolOptionLabel(school, schools) {
  var sameName = schools.filter(function (s) {
    return s.name === school.name;
  });
  if (sameName.length < 2) return school.name;
  // Multi-building campuses share a name — disambiguate without hiding real pins.
  var bit = school.address || school.grades || school.id;
  return school.name + " · " + bit;
}

function fillSchoolSelect(schools) {
  var sel = $("school-select");
  var current = state.schoolId;
  sel.innerHTML = "";
  var first = document.createElement("option");
  first.value = "";
  first.textContent = schools.length ? "Choose a school" : "No schools match";
  sel.appendChild(first);
  schools.forEach(function (s) {
    var opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = schoolOptionLabel(s, schools);
    sel.appendChild(opt);
  });
  if (current && schools.some(function (s) { return s.id === current; })) sel.value = current;
  else { state.schoolId = ""; sel.value = ""; }
}

function showPinCard(school) {
  var card = $("pin-card");
  if (!card) return;
  if (!school) { card.hidden = true; card.innerHTML = ""; return; }
  card.hidden = false;
  card.innerHTML = "";
  var face = document.createElement("span");
  face.className = "face-badge";
  face.style.background = faceColor(school.id);
  face.textContent = school.initials;
  var copy = document.createElement("div");
  copy.innerHTML = "";
  var name = document.createElement("h2");
  name.textContent = school.name;
  var meta = document.createElement("p");
  meta.textContent = school.district + " · " + school.grades;
  var health = document.createElement("p");
  health.className = "pin-health";
  health.textContent = school.emoji + "  " + school.label + " · " + school.score + " out of " + school.outOf + " (demo)";
  var enroll = document.createElement("p");
  if (school.enrollment) {
    enroll.textContent = "About " + Number(school.enrollment).toLocaleString("en-US") + " students (approximate, MA DESE)";
  }
  var link = document.createElement("a");
  link.className = "open-dash";
  link.href = dashboardUrl(school.id);
  link.textContent = "Open dashboard";
  link.addEventListener("click", function () {
    if (typeof rememberSchool === "function") rememberSchool(school.id);
  });
  copy.appendChild(name);
  copy.appendChild(meta);
  copy.appendChild(health);
  if (school.enrollment) copy.appendChild(enroll);
  copy.appendChild(link);
  card.appendChild(face);
  card.appendChild(copy);
}

function renderCards(schools) {
  var note = $("no-match");
  if (note) note.hidden = schools.length !== 0;
}

function boundsFor(schools, districtIds) {
  var pts = [];
  schools.forEach(function (s) { pts.push([s.lat, s.lon]); });
  (districtIds || []).forEach(function (id) {
    var g = DISTRICT_BOUNDARIES.districts[id];
    if (!g) return;
    function walk(c) {
      if (!c) return;
      if (typeof c[0] === "number") { pts.push([c[1], c[0]]); return; }
      c.forEach(walk);
    }
    walk(g.coordinates);
  });
  return pts;
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  var i = (sorted.length - 1) * p;
  var lo = Math.floor(i);
  var hi = Math.ceil(i);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

/** Drop a few geographic outliers so the city reads at a useful zoom. */
function coreBounds(schools) {
  if (!schools || schools.length < 12) return null;
  var lats = schools.map(function (s) { return s.lat; }).sort(function (a, b) { return a - b; });
  var lons = schools.map(function (s) { return s.lon; }).sort(function (a, b) { return a - b; });
  var south = percentile(lats, 0.08);
  var north = percentile(lats, 0.92);
  var west = percentile(lons, 0.08);
  var east = percentile(lons, 0.92);
  if (!(south < north && west < east)) return null;
  return [
    [south, west],
    [north, east],
  ];
}

function schoolsOverviewMaxZoom(n) {
  if (n <= 1) return 15;
  if (n <= 8) return 14;
  // Boston's ~100 pins still read well at 13; 12 makes the city a tiny cluster.
  if (n <= 160) return 13;
  return 12;
}

function mapPanelPad(schoolCount) {
  var panel = document.querySelector(".map-panel");
  var top = 130;
  if (panel) {
    var h = panel.getBoundingClientRect().height;
    if (h && isFinite(h)) top = Math.round(h + 18);
  }
  // Desktop panel is left-docked; keep left pad modest. Mobile panel is full width on top.
  var wide = window.matchMedia && window.matchMedia("(min-width: 640px)").matches;
  return {
    paddingTopLeft: wide ? [28, Math.max(24, top - 40)] : [16, top],
    paddingBottomRight: wide ? [28, 72] : [16, 64],
    // City-wide Boston reads best at 12; fewer pins can go closer. flyTo handles a single pick.
    maxZoom: schoolsOverviewMaxZoom(schoolCount || 0),
  };
}

function fitTo(schools, districtIds) {
  if (useLeaflet && map && schools && schools.length) {
    var pad = mapPanelPad(schools.length);
    var core = !state.query && schools.length >= 12 ? coreBounds(schools) : null;
    var bounds = core;
    if (!bounds) {
      var pts = boundsFor(schools, districtIds);
      if (!pts.length) return;
      bounds = pts;
    }
    map.fitBounds(bounds, {
      paddingTopLeft: pad.paddingTopLeft,
      paddingBottomRight: pad.paddingBottomRight,
      maxZoom: pad.maxZoom,
    });
    setTimeout(function () {
      if (map) map.invalidateSize({ animate: false });
    }, 60);
  } else if (!useLeaflet) {
    drawFallback(schools, districtIds);
  }
}

function pinHtml(school) {
  var color = faceColor(school.id);
  var size = pinSize(school);
  var font = Math.max(8, Math.round(size * 0.32));
  return '<button type="button" class="face-pin" data-id="' + school.id + '" aria-label="' +
    school.name.replace(/"/g, "") + '">' +
    '<span class="face-badge" style="background:' + color + ";width:" + size + "px;height:" + size + "px;font-size:" + font + 'px">' +
    school.initials + "</span>" +
    '<span class="pin-point" aria-hidden="true"></span></button>';
}

function clearOutlineLayers() {
  if (outlineLayer && map && map.hasLayer(outlineLayer)) map.removeLayer(outlineLayer);
  if (haloLayer && map && map.hasLayer(haloLayer)) map.removeLayer(haloLayer);
  outlineLayer = null;
  haloLayer = null;
}

function clearLeafletLayers() {
  if (pinLayer) { pinLayer.clearLayers(); }
  clearOutlineLayers();
  markersById = {};
}

function convexHullGeo(schools) {
  var pts = schools.map(function (s) { return [s.lon, s.lat]; });
  if (pts.length === 0) return null;
  if (pts.length === 1) {
    var lon = pts[0][0], lat = pts[0][1], p = 0.01;
    return { type: "Polygon", coordinates: [[[lon-p,lat-p],[lon+p,lat-p],[lon+p,lat+p],[lon-p,lat+p],[lon-p,lat-p]]] };
  }
  pts.sort(function (a, b) { return a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]; });
  function cross(o, a, b) { return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]); }
  var lower = [];
  pts.forEach(function (p) {
    while (lower.length >= 2 && cross(lower[lower.length-2], lower[lower.length-1], p) <= 0) lower.pop();
    lower.push(p);
  });
  var upper = [];
  for (var i = pts.length-1; i >= 0; i -= 1) {
    var p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length-2], upper[upper.length-1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop(); upper.pop();
  var ring = lower.concat(upper);
  if (ring.length < 3) {
    var lons = pts.map(function (p) { return p[0]; });
    var lats = pts.map(function (p) { return p[1]; });
    var pad = 0.008;
    var minX = Math.min.apply(null, lons)-pad, maxX = Math.max.apply(null, lons)+pad;
    var minY = Math.min.apply(null, lats)-pad, maxY = Math.max.apply(null, lats)+pad;
    ring = [[minX,minY],[maxX,minY],[maxX,maxY],[minX,maxY]];
  }
  ring.push(ring[0]);
  return { type: "Polygon", coordinates: [ring] };
}

function geometryForDistrict(id, schools) {
  var pack = typeof DISTRICT_BOUNDARIES !== "undefined" ? DISTRICT_BOUNDARIES : null;
  var g = pack && pack.districts && pack.districts[id];
  if (g) return { geometry: g, approximate: false };
  var hull = convexHullGeo((schools || []).filter(function (s) { return s.districtId === id; }));
  if (!hull) return null;
  return { geometry: hull, approximate: true };
}

function ensureDistrictPanes() {
  if (!map || !map.createPane) return;
  if (!map.getPane("districtHalo")) {
    map.createPane("districtHalo");
    map.getPane("districtHalo").style.zIndex = 450;
  }
  if (!map.getPane("districtOutline")) {
    map.createPane("districtOutline");
    map.getPane("districtOutline").style.zIndex = 455;
  }
}

function drawDistrictOutlines(districtIds, schools) {
  clearOutlineLayers();
  if (!map || !districtIds || !districtIds.length) return;
  ensureDistrictPanes();
  haloLayer = L.geoJSON(null, {
    pane: "districtHalo",
    style: {
      color: "#ffffff",
      weight: 8,
      opacity: 0.95,
      fill: false,
      lineJoin: "round",
      lineCap: "round",
    },
  }).addTo(map);
  outlineLayer = L.geoJSON(null, {
    pane: "districtOutline",
    style: {
      color: "#ef6a32",
      weight: 3,
      opacity: 1,
      fillColor: "#ef6a32",
      fillOpacity: 0.14,
      dashArray: null,
      lineJoin: "round",
      lineCap: "round",
    },
    onEachFeature: function (feature, layer) {
      layer.on("click", function () {
        if (feature.properties && feature.properties.id) {
          state.districtId = feature.properties.id;
          if ($("district-select")) $("district-select").value = feature.properties.id;
        }
      });
    },
  }).addTo(map);
  (districtIds || []).forEach(function (id) {
    var found = geometryForDistrict(id, schools);
    if (!found) return;
    var feature = { type: "Feature", properties: { id: id, approximate: found.approximate }, geometry: found.geometry };
    haloLayer.addData(feature);
    outlineLayer.addData(feature);
  });
  if (outlineLayer) outlineLayer.bringToFront();
}

function drawLeaflet(schools, districtIds) {
  clearLeafletLayers();
  drawDistrictOutlines(districtIds, schools);
  schools.forEach(function (s) {
    var size = pinSize(s);
    var icon = L.divIcon({
      className: "face-pin-wrap",
      html: pinHtml(s),
      iconSize: [size, size + 12],
      iconAnchor: [size / 2, size + 10],
      popupAnchor: [0, -(size + 4)]
    });
    var m = L.marker([s.lat, s.lon], { icon: icon, title: s.name }).addTo(pinLayer);
    var pad = mapPanelPad(schools.length);
    m.bindPopup(schoolPopupHtml(s), {
      className: "school-popup-wrap",
      maxWidth: 280,
      closeButton: true,
      autoPan: true,
      autoPanPaddingTopLeft: pad.paddingTopLeft,
      autoPanPaddingBottomRight: pad.paddingBottomRight,
    });
    m.on("click", function () {
      if (typeof rememberSchool === "function") rememberSchool(s.id);
      state.schoolId = s.id;
      state.districtId = s.districtId;
      if ($("school-select")) $("school-select").value = s.id;
      if ($("district-select") && s.districtId) $("district-select").value = s.districtId;
      drawDistrictOutlines([s.districtId], visibleSchools());
    });
    m.on("popupopen", function (event) {
      if (typeof rememberSchool === "function") rememberSchool(s.id);
      var el = event.popup && event.popup.getElement();
      if (el && window.L && L.DomEvent) {
        L.DomEvent.disableClickPropagation(el);
        L.DomEvent.disableScrollPropagation(el);
      }
      var link = el && el.querySelector("a.open-school");
      if (link) {
        link.setAttribute("href", dashboardUrl(s.id));
        if (!link.dataset.navBound) {
          link.dataset.navBound = "1";
          link.addEventListener("click", function (ev) {
            ev.stopPropagation();
            if (typeof rememberSchool === "function") rememberSchool(s.id);
            var target = link.getAttribute("href") || dashboardUrl(s.id);
            window.location.href = target;
          });
        }
      }
    });
    markersById[s.id] = m;
  });
}

function project(lon, lat, bbox, w, h, pad) {
  var x = pad + (lon - bbox[0]) / (bbox[2] - bbox[0]) * (w - 2 * pad);
  var y = pad + (bbox[3] - lat) / (bbox[3] - bbox[1]) * (h - 2 * pad);
  return [x, y];
}

function pathFromGeom(geom, bbox, w, h, pad) {
  function ring(r) {
    return r.map(function (p) {
      var xy = project(p[0], p[1], bbox, w, h, pad);
      return xy[0].toFixed(1) + "," + xy[1].toFixed(1);
    }).join(" ");
  }
  var d = "";
  if (geom.type === "Polygon") {
    geom.coordinates.forEach(function (r) { d += "M" + ring(r) + "Z "; });
  } else if (geom.type === "MultiPolygon") {
    geom.coordinates.forEach(function (poly) {
      poly.forEach(function (r) { d += "M" + ring(r) + "Z "; });
    });
  }
  return d;
}

function drawFallback(schools, districtIds) {
  var svg = $("fallback-svg");
  var w = 400, h = 460, pad = 18;
  var bbox = [-71.28, 42.22, -71.00, 42.50];
  var pts = boundsFor(schools, districtIds);
  if (pts.length) {
    var lats = pts.map(function (p) { return p[0]; });
    var lons = pts.map(function (p) { return p[1]; });
    var minLat = Math.min.apply(null, lats), maxLat = Math.max.apply(null, lats);
    var minLon = Math.min.apply(null, lons), maxLon = Math.max.apply(null, lons);
    var padDeg = 0.02;
    bbox = [minLon - padDeg, minLat - padDeg, maxLon + padDeg, maxLat + padDeg];
  }
  var html = '<rect width="400" height="460" rx="28" fill="#fff8f0"/>';
  html += '<text x="20" y="28" fill="#5c5146" font-size="12" font-family="Nunito,sans-serif" font-weight="800">Greater Boston (outline map)</text>';
  (districtIds || []).forEach(function (id) {
    var g = DISTRICT_BOUNDARIES.districts[id];
    if (!g) return;
    html += '<path d="' + pathFromGeom(g, bbox, w, h, pad) + '" fill="rgba(255,176,128,0.25)" stroke="#ef6a32" stroke-width="2.5" stroke-linejoin="round"/>';
  });
  schools.forEach(function (s) {
    var xy = project(s.lon, s.lat, bbox, w, h, pad);
    var c = faceColor(s.id);
    var pr = pinSize(s) / 2;
    var font = Math.max(7, Math.round(pr * 0.7));
    html += '<g class="fb-pin" data-id="' + s.id + '" transform="translate(' + xy[0].toFixed(1) + ',' + xy[1].toFixed(1) + ')">' +
      '<circle r="' + (pr + 2) + '" fill="#ef6a32"/><circle r="' + pr + '" fill="' + c + '"/>' +
      '<text text-anchor="middle" dy="' + (font * 0.35).toFixed(1) + '" font-size="' + font + '" font-weight="800" font-family="Nunito,sans-serif" fill="#2c241c">' + s.initials + "</text></g>";
  });
  svg.innerHTML = html;
  svg.querySelectorAll(".fb-pin").forEach(function (g) {
    g.style.cursor = "pointer";
    g.addEventListener("click", function () { selectSchool(g.getAttribute("data-id"), true); });
  });
}

function refresh(opts) {
  opts = opts || {};
  var schools = visibleSchools();
  fillSchoolSelect(schools);
  var dIds = [];
  if (state.query) dIds = visibleDistrictIds(schools);
  else if (state.districtId) dIds = [state.districtId];
  else if (state.schoolId) {
    var selected = findSchool(state.schoolId);
    if (selected) dIds = [selected.districtId];
  }
  renderCards(schools);
  var clear = $("search-clear");
  if (clear) clear.hidden = !(state.query && state.query.trim());
  persistMapState();
  if (!schools.length) {
    if (useLeaflet) { clearLeafletLayers(); }
    else drawFallback([], []);
    showPinCard(null);
    return;
  }
  if (useLeaflet) {
    drawLeaflet(schools, dIds);
    // Refit on filter/search/live swap — not on every pin click (those use flyTo).
    if (opts.fit !== false) fitTo(schools, dIds);
  } else {
    drawFallback(schools, dIds);
  }
  if (state.schoolId) {
    var s = findSchool(state.schoolId);
    if (s && schools.some(function (x) { return x.id === s.id; })) showPinCard(s);
    else showPinCard(null);
  } else {
    showPinCard(null);
  }
  persistMapState();
  if (state.schoolId && $("school-select")) $("school-select").value = state.schoolId;
}


function schoolPopupHtml(school) {
  var enroll = "";
  if (school.enrollment) {
    enroll = school.live
      ? Number(school.enrollment).toLocaleString("en-US") + " students (live SY2026)"
      : "About " + Number(school.enrollment).toLocaleString("en-US") + " students (approximate, MA DESE)";
  }
  var href = dashboardUrl(school.id);
  var html = '<div class="school-popup">';
  html += '<p class="popup-name">' + escapeHtml(school.name) + "</p>";
  html +=
    '<p class="popup-meta">' +
    escapeHtml(school.district) +
    (school.grades ? " · " + escapeHtml(school.grades) : "") +
    (school.address ? " · " + escapeHtml(school.address) : "") +
    "</p>";
  if (school.label && school.score != null) {
    html +=
      '<p class="popup-health">' +
      escapeHtml(school.emoji || "") +
      "  " +
      escapeHtml(school.label) +
      " · " +
      school.score +
      " out of " +
      (school.outOf || 5) +
      "</p>";
  }
  if (enroll) html += '<p class="popup-enroll">' + escapeHtml(enroll) + "</p>";
  html += '<a class="open-school" href="' + href + '">Open school</a>';
  html += "</div>";
  return html;
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openSchoolPopup(id, fly) {
  var s = findSchool(id);
  var marker = markersById[id];
  if (!s) return;
  state.schoolId = id;
  if ($("school-select")) $("school-select").value = id;
  if (typeof rememberSchool === "function") rememberSchool(id);
  if (useLeaflet && map && marker) {
    var opened = false;
    function reveal() {
      if (opened || !map || !marker) return;
      opened = true;
      map.invalidateSize({ animate: false });
      marker.openPopup();
      // Second pan after layout — keeps the popup clear of the floating search panel.
      setTimeout(function () {
        if (!map || !marker.isPopupOpen || !marker.isPopupOpen()) return;
        var pad = mapPanelPad(visibleSchools().length);
        if (typeof map.panInside === "function") {
          map.panInside(marker.getLatLng(), {
            paddingTopLeft: pad.paddingTopLeft,
            paddingBottomRight: pad.paddingBottomRight,
            animate: true,
          });
        }
      }, 80);
    }
    if (fly) {
      map.once("moveend", reveal);
      map.flyTo([s.lat, s.lon], Math.max(map.getZoom(), 13), { duration: 0.55 });
      // Safety if fly is a no-op (already centered).
      setTimeout(function () {
        if (!opened) reveal();
      }, 750);
    } else {
      reveal();
    }
  } else if (!useLeaflet) {
    showPinCard(s);
  }
}

function dashboardUrl(id) {
  return "school.html?school=" + encodeURIComponent(id);
}

function openDashboard(id) {
  if (!id) return;
  if (typeof rememberSchool === "function") rememberSchool(id);
  window.location.href = dashboardUrl(id);
}

function selectSchool(id, pan, navigate) {
  // navigate is ignored: name picks fly to the pin and open the in-map popup.
  openSchoolPopup(id, !!pan);
}

function onSearchInput() {
  var input = $("school-search");
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    state.query = input.value;
    if (state.schoolId) {
      var still = visibleSchools().some(function (s) { return s.id === state.schoolId; });
      if (!still) state.schoolId = "";
    }
    refresh();
  }, 200);
}

function setMapCredit(text) {
  var el = $("map-credit");
  if (el) el.textContent = text;
}

function addEsriLightLayer() {
  // Key-free calm basemap — CARTO now watermarks hosts without an API key.
  return L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 16,
      attribution: "Tiles © Esri — Esri, HERE, Garmin, FAO, NOAA, USGS",
    },
  );
}

function addEsriStreetLayer() {
  return L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 19,
      attribution:
        "Tiles © Esri — Sources: Esri, HERE, Garmin, USGS, OpenStreetMap contributors",
    },
  );
}

function isHostedHttp() {
  var protocol = (window.location && window.location.protocol) || "";
  return protocol === "http:" || protocol === "https:";
}

function isFileProtocol() {
  var protocol = (window.location && window.location.protocol) || "";
  return protocol === "file:";
}

var ESRI_LIGHT_CREDIT =
  "Tiles © Esri (light gray). District outlines: MassGIS municipalities, simplified.";
var ESRI_STREET_CREDIT =
  "Tiles © Esri — Sources: Esri, HERE, Garmin, USGS, OpenStreetMap contributors. District outlines: MassGIS municipalities, simplified.";

function attachLayerWithFallback(layer, onFail) {
  var swapped = false;
  var tileErrors = 0;
  var tileLoaded = false;
  layer.on("tileload", function () { tileLoaded = true; });
  layer.on("tileerror", function () {
    if (tileLoaded || swapped) return;
    tileErrors += 1;
    if (tileErrors >= 3) {
      swapped = true;
      try { map.removeLayer(layer); } catch (e) {}
      onFail();
    }
  });
  layer.addTo(map);
}

function attachHostedTiles() {
  setMapCredit(ESRI_LIGHT_CREDIT);
  attachLayerWithFallback(addEsriLightLayer(), function () {
    setMapCredit(ESRI_STREET_CREDIT);
    addEsriStreetLayer().addTo(map);
  });
}

function attachFileTiles() {
  addEsriLightLayer().addTo(map);
  setMapCredit(ESRI_LIGHT_CREDIT);
}

function initLeaflet() {
  if (!window.L) throw new Error("Leaflet failed to load");
  useLeaflet = true;
  $("map").hidden = false;
  $("map-fallback").hidden = true;
  map = L.map("map", { scrollWheelZoom: true, zoomControl: false }).setView([42.36, -71.12], 11);
  L.control.zoom({ position: "bottomright" }).addTo(map);

  // Always key-free Esri — keeps Roland's face pins on a calm basemap.
  if (isFileProtocol() || !isHostedHttp()) {
    attachFileTiles();
  } else {
    attachHostedTiles();
  }

  outlineLayer = L.geoJSON(null).addTo(map);
  pinLayer = L.layerGroup().addTo(map);

  function sizeMap() {
    if (map) map.invalidateSize();
  }
  setTimeout(sizeMap, 50);
  setTimeout(sizeMap, 250);
  setTimeout(sizeMap, 800);
  window.addEventListener("resize", sizeMap);
}

function initFallback() {
  useLeaflet = false;
  $("map").hidden = true;
  $("map-fallback").hidden = false;
  $("map-credit").textContent = "Simple outline map (tiles unavailable). District outlines: MassGIS municipalities, simplified.";
}

function readLivePreference() {
  // Boston desk defaults to live pins so everyone lands on the real city view.
  try {
    var raw = localStorage.getItem(LIVE_TOGGLE_KEY);
    if (raw === null || raw === undefined) return true;
    return raw === "1";
  } catch (e) {
    return true;
  }
}
function saveLivePreference(on) {
  try { localStorage.setItem(LIVE_TOGGLE_KEY, on ? "1" : "0"); } catch (e) {}
}
function syncLiveToggle(on) {
  var toggle = document.getElementById("live-toggle");
  if (!toggle) return;
  toggle.checked = !!on;
  toggle.setAttribute("aria-checked", on ? "true" : "false");
  var label = document.getElementById("toggle-label");
  if (label) label.textContent = on ? "Real data" : "Demo data";
  var bar = document.getElementById("status-bar");
  if (bar) {
    bar.classList.toggle("is-live", !!on);
    if (!on) bar.classList.remove("is-error");
  }
}

function boot() {
  if (window.L && !window.leafletFailed) {
    try { initLeaflet(); }
    catch (e) { initFallback(); }
  } else {
    initFallback();
  }

  fillDistrictSelect();
  $("district-select").addEventListener("change", function () {
    state.districtId = this.value;
    if (state.schoolId) {
      var s = findSchool(state.schoolId);
      if (s && state.districtId && s.districtId !== state.districtId) state.schoolId = "";
    }
    refresh();
  });
  $("school-select").addEventListener("change", function () {
    if (this.value) selectSchool(this.value, true, true);
    else { state.schoolId = ""; showPinCard(null); }
  });
  $("school-search").addEventListener("input", onSearchInput);
  $("search-clear").addEventListener("click", function () {
    $("school-search").value = "";
    state.query = "";
    refresh();
    $("school-search").focus();
  });

  var toggle = $("live-toggle");
  var prefer = readLivePreference();
  syncLiveToggle(prefer);
  if (prefer) {
    $("data-status").textContent = "Loading live Boston pins…";
    loadLiveMapSchools();
  } else {
    $("data-status").textContent = "Showing demo data";
  }
  toggle.addEventListener("change", function () {
    var on = !!toggle.checked;
    syncLiveToggle(on);
    saveLivePreference(on);
    if (on) {
      $("data-status").textContent = "Loading live Boston pins…";
      loadLiveMapSchools();
    } else {
      liveMapSchools = null;
      state.districtId = "";
      fillDistrictSelect();
      $("data-status").textContent = "Showing demo data";
      var bar = $("status-bar");
      if (bar) bar.classList.remove("is-error");
      refresh({ fit: true });
    }
  });

  restoreMapState();
  applyRestoredControls();
  refresh();
  applyRestoredControls();
  setTimeout(function () { if (map) map.invalidateSize(); }, 200);
}

function startMap() {
  try {
    boot();
  } catch (error) {
    console.error("Map failed to start:", error);
    try { initFallback(); refresh(); } catch (e2) { console.error(e2); }
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startMap);
else startMap();
