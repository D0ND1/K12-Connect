/* Shared fetch shim: on GitHub Pages, API routes become baked JSON under data/. */
function apiUrl(path) {
  var root = document.documentElement.getAttribute("data-static");
  if (!root) return path;
  if (path.indexOf("/api/buildings") === 0) return root + "data/buildings.json";
  if (path.indexOf("/api/desk") === 0) return root + "data/desk.json";
  if (path.indexOf("/api/briefs") === 0) return root + "data/briefs.json";
  if (path.indexOf("/api/fuse") === 0) {
    var q = path.split("buildingId=")[1] || "";
    var id = decodeURIComponent(q.split("&")[0]);
    return root + "data/fuse/" + id + ".json";
  }
  return path;
}

function deskHref() {
  return document.documentElement.getAttribute("data-static") ? "desk/" : "/desk";
}

function integrityHref() {
  return document.documentElement.getAttribute("data-static")
    ? "integrity.html"
    : "/prototype/integrity.html";
}

function mapHref() {
  return document.documentElement.getAttribute("data-static") ? "./" : "/prototype/index.html";
}
