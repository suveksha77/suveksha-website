/* Google Gemini API from a static page (works on GitHub Pages).
   The key is typed by each visitor. It is NEVER stored in this file. */
try { const t = localStorage.getItem("theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) {}

const API = "https://generativelanguage.googleapis.com/v1beta/";

/* Optional: URL of your own proxy (see the guide, chapter 12).
   When set, visitors need no key and the real key stays on the server. */
const PROXY_URL = "";

const $ = id => document.getElementById(id);
const keyEl = $("g-key"), rememberEl = $("g-remember"), modelEl = $("g-model");
const statusEl = $("g-status"), outEl = $("g-out"), sendBtn = $("g-send");

/* ---------- Remember the key for this tab only (sessionStorage) ---------- */
try {
  const saved = sessionStorage.getItem("gemini-key");
  if (saved) { keyEl.value = saved; rememberEl.checked = true; }
} catch (e) {}

function persistKey() {
  try {
    if (rememberEl.checked && keyEl.value) sessionStorage.setItem("gemini-key", keyEl.value);
    else sessionStorage.removeItem("gemini-key");
  } catch (e) {}
}
rememberEl.addEventListener("change", persistKey);
keyEl.addEventListener("change", persistKey);

if (PROXY_URL) {
  keyEl.closest("form").querySelectorAll("#g-key, #g-remember").forEach(el => (el.disabled = true));
  keyEl.placeholder = "Not needed: using the proxy";
}

/* ---------- Helper: call the API with a timeout and readable errors ---------- */
async function api(url, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(explain(res.status, data));
    return data;
  } catch (err) {
    if (err.name === "AbortError") throw new Error("The request took longer than 30 seconds.");
    if (err instanceof TypeError) throw new Error("Network error. Check your connection, or whether a school filter or browser extension blocks googleapis.com.");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function explain(status, data) {
  const msg = data && data.error && data.error.message ? data.error.message : "";
  const hints = {
    400: "The request or the API key was rejected. Check that the key is pasted completely.",
    403: "Access denied. The key may be restricted to other websites, or the Gemini API is not enabled for it.",
    404: "Model not found. Press “List models” and pick a current name.",
    429: "Too many requests or free quota used up. Wait a minute and try again.",
    500: "Google had an internal error. Try again shortly.",
    503: "The model is overloaded. Try again shortly."
  };
  return `Error ${status}. ${hints[status] || ""} ${msg}`.trim();
}

function headers() {
  const h = { "Content-Type": "application/json" };
  if (!PROXY_URL) h["x-goog-api-key"] = keyEl.value.trim();   // header, not ?key= in the URL
  return h;
}

function cleanModel() { return modelEl.value.trim().replace(/^models\//, ""); }

/* ---------- List models ---------- */
$("g-list").addEventListener("click", async () => {
  if (!PROXY_URL && !keyEl.value.trim()) { statusEl.textContent = "Paste your API key first."; return; }
  statusEl.textContent = "Loading models…";
  try {
    const data = await api(API + "models?pageSize=100", { headers: headers() });
    const names = (data.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map(m => m.name.replace(/^models\//, ""))
      .filter(n => n.startsWith("gemini"));
    const list = $("g-models");
    list.innerHTML = "";
    names.forEach(n => { const o = document.createElement("option"); o.value = n; list.appendChild(o); });
    statusEl.textContent = names.length + " models available. Click the Model box and choose one.";
  } catch (err) {
    statusEl.textContent = err.message;
  }
});

/* ---------- Send a prompt ---------- */
$("g-form").addEventListener("submit", async e => {
  e.preventDefault();
  const prompt = $("g-prompt").value.trim();
  if (!prompt) { statusEl.textContent = "Write a prompt first."; return; }
  if (!PROXY_URL && !keyEl.value.trim()) { statusEl.textContent = "Paste your API key first."; return; }

  persistKey();
  sendBtn.disabled = true;
  outEl.hidden = true;
  statusEl.textContent = "Waiting for Gemini…";

  try {
    const url = PROXY_URL || `${API}models/${encodeURIComponent(cleanModel())}:generateContent`;
    const data = await api(url, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] })
    });

    const block = data.promptFeedback && data.promptFeedback.blockReason;
    if (block) throw new Error("The prompt was blocked (" + block + "). Rephrase it.");

    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.filter(p => !p.thought).map(p => p.text || "").join("");
    outEl.textContent = text || "(The model returned no text.)";   // textContent = safe, no HTML injection
    outEl.hidden = false;
    statusEl.textContent = "Done.";
  } catch (err) {
    statusEl.textContent = err.message;
  } finally {
    sendBtn.disabled = false;
  }
});
