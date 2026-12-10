/* OpenStreetMap + Leaflet demo – works locally (via a web server) and on GitHub Pages */
try { const t = localStorage.getItem("theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) {}

const statusEl = document.getElementById("map-status");
const resultsEl = document.getElementById("results");
const say = msg => (statusEl.textContent = msg);

if (location.protocol === "file:") document.getElementById("file-warning").hidden = false;

if (typeof L === "undefined") {
  say("The Leaflet library did not load. Check your internet connection or network filter.");
  throw new Error("Leaflet not loaded");
}

/* ---------- Map and tile layer ---------- */
const map = L.map("map").setView([20, 0], 2);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  referrerPolicy: "strict-origin-when-cross-origin"   // OSM policy: always send a Referer
}).addTo(map);

const markers = L.layerGroup().addTo(map);

function addMarker(lat, lng, title, note) {
  const box = document.createElement("div");           // build popup with DOM = no HTML injection
  const b = document.createElement("strong");
  b.textContent = title;
  box.append(b);
  if (note) { box.append(document.createElement("br"), document.createTextNode(note)); }
  return L.marker([lat, lng]).bindPopup(box).addTo(markers);
}

/* ---------- Search with Nominatim (max 1 request / second) ---------- */
let lastSearch = 0;

document.getElementById("search-form").addEventListener("submit", async e => {
  e.preventDefault();
  const q = document.getElementById("q").value.trim();
  if (!q) return;
  const wait = lastSearch + 1100 - Date.now();
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastSearch = Date.now();

  say("Searching…");
  resultsEl.innerHTML = "";
  try {
    const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=" + encodeURIComponent(q);
    const res = await fetch(url);                        // no custom headers: avoids CORS pre-flight
    if (!res.ok) throw new Error("Server answered " + res.status);
    const places = await res.json();
    if (!places.length) { say("No place found. Try a more general name."); return; }
    say(places.length + " result(s). Choose one:");
    places.forEach(p => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = p.display_name;
      btn.addEventListener("click", () => {
        markers.clearLayers();
        const lat = +p.lat, lng = +p.lon;
        addMarker(lat, lng, p.name || q, p.display_name).openPopup();
        map.flyTo([lat, lng], 14);
      });
      li.appendChild(btn);
      resultsEl.appendChild(li);
    });
  } catch (err) {
    say("Search failed: " + err.message + ". Check your connection and try again in a few seconds.");
  }
});

/* ---------- Geolocation (needs https or localhost) ---------- */
document.getElementById("locate").addEventListener("click", () => {
  if (!("geolocation" in navigator)) { say("Your browser does not support geolocation."); return; }
  say("Waiting for permission…");
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude, longitude, accuracy } = pos.coords;
      markers.clearLayers();
      addMarker(latitude, longitude, "You are here", "Accuracy about " + Math.round(accuracy) + " m").openPopup();
      map.flyTo([latitude, longitude], 15);
      say("Location found.");
    },
    err => say("Could not get your location (" + err.message + ")."),
    { enableHighAccuracy: false, timeout: 10000 }
  );
});

/* ---------- Click the map to read coordinates ---------- */
map.on("click", e => {
  L.popup().setLatLng(e.latlng)
    .setContent("Lat " + e.latlng.lat.toFixed(5) + ", Lng " + e.latlng.lng.toFixed(5))
    .openOn(map);
});

/* ---------- Load markers from your own JSON file ---------- */
document.getElementById("load-places").addEventListener("click", async () => {
  try {
    const res = await fetch("data/places.json");         // relative path: works in a project folder too
    if (!res.ok) throw new Error("file answered " + res.status);
    const places = await res.json();
    markers.clearLayers();
    const bounds = places.map(p => {
      addMarker(p.lat, p.lng, p.name, p.note);
      return [p.lat, p.lng];
    });
    map.fitBounds(bounds, { padding: [30, 30] });
    say(places.length + " places loaded from data/places.json.");
  } catch (err) {
    say(location.protocol === "file:"
      ? "Browsers block fetch() on file:// pages. Use Live Server or GitHub Pages."
      : "Could not load data/places.json: " + err.message);
  }
});
