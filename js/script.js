/* =====================================================
   Portfolio starter – edit the CONFIG block below first!
   ===================================================== */
const CONFIG = {
  name: "Suveksha Shrestha",
  username: "suveksha77",            // your GitHub username
  repo: "suveksha77.github.io",      // repository name (user site)
  bio: "I am a Web Design Fundamentals student. This site is written in plain HTML, CSS and JavaScript, and it is hosted for free on GitHub Pages.",
  skills: ["HTML5", "CSS3", "Flexbox", "CSS Grid", "JavaScript", "Git & GitHub", "Responsive design"],
  projects: [
    { title: "Landing page", type: "HTML/CSS", text: "A responsive one-page layout built with semantic HTML and CSS Grid.", link: "#" },
    { title: "Café menu", type: "HTML/CSS", text: "A styled menu with Flexbox, custom properties and a print stylesheet.", link: "#" },
    { title: "To-do list", type: "JavaScript", text: "Add, complete and delete tasks with DOM manipulation and events.", link: "#" },
    { title: "Weather widget", type: "JavaScript", text: "Fetches data from a public API and shows the result on the page.", link: "#" },
    { title: "Team dashboard", type: "Framework", text: "A small component-based interface built with a JavaScript framework.", link: "#" }
  ]
};

/* ---------- 1. Fill in personal details ---------- */
document.title = CONFIG.name + " – Web Design Portfolio";
document.querySelectorAll('[data-bind="name"]').forEach(el => (el.textContent = CONFIG.name));
document.querySelectorAll('[data-bind="bio"]').forEach(el => (el.textContent = CONFIG.bio));

const siteUrl = CONFIG.repo === CONFIG.username + ".github.io"
  ? `https://${CONFIG.repo}`
  : `https://${CONFIG.username}.github.io/${CONFIG.repo}`;
document.getElementById("site-url").textContent = siteUrl;

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("loaded-at").textContent = new Date().toLocaleTimeString();

/* ---------- 2. Skills list ---------- */
const skillList = document.getElementById("skills");
CONFIG.skills.forEach(skill => {
  const li = document.createElement("li");
  li.textContent = skill;
  skillList.appendChild(li);
});

/* ---------- 3. Projects with filter buttons ---------- */
const list = document.getElementById("project-list");
const filterBox = document.getElementById("filters");
const categories = ["All", ...new Set(CONFIG.projects.map(p => p.type))];
let activeFilter = "All";

function renderProjects() {
  list.innerHTML = "";
  CONFIG.projects
    .filter(p => activeFilter === "All" || p.type === activeFilter)
    .forEach(p => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `
        <span class="tag">${p.type}</span>
        <h3>${p.title}</h3>
        <p>${p.text}</p>
        <a href="${p.link}">View project</a>`;
      list.appendChild(card);
    });
}

function renderFilters() {
  filterBox.innerHTML = "";
  categories.forEach(cat => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = cat;
    btn.setAttribute("aria-pressed", String(cat === activeFilter));
    btn.addEventListener("click", () => {
      activeFilter = cat;
      renderFilters();
      renderProjects();
    });
    filterBox.appendChild(btn);
  });
}
renderFilters();
renderProjects();

/* ---------- 4. Dark / light theme (remembered with localStorage) ---------- */
const root = document.documentElement;
const themeBtn = document.getElementById("theme-toggle");

function currentTheme() {
  return root.dataset.theme ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}
function applyTheme(theme) {
  root.dataset.theme = theme;
  themeBtn.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} theme`);
}
try {
  const saved = localStorage.getItem("theme");
  if (saved) root.dataset.theme = saved;
} catch (e) { /* storage may be blocked – ignore */ }
applyTheme(currentTheme());

themeBtn.addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch (e) { }
});

/* ---------- 5. Mobile menu ---------- */
const menuBtn = document.getElementById("menu-toggle");
const nav = document.getElementById("nav");

function setMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", e => { if (e.target.tagName === "A") setMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

/* ---------- 6. Contact form validation ----------
   GitHub Pages is static hosting, so there is no server to receive the form.
   Here we only validate and show a message. To receive real messages, connect
   a form service (e.g. Formspree) – see the guide, "Next steps".          */
const form = document.getElementById("contact-form");
const note = document.getElementById("form-note");

function setError(id, message) {
  const input = document.getElementById("f-" + id);
  document.getElementById("e-" + id).textContent = message;
  input.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}

form.addEventListener("submit", e => {
  e.preventDefault();
  const name = form.elements["name"].value.trim();
  const email = form.elements["email"].value.trim();
  const msg = form.elements["message"].value.trim();

  const okName = setError("name", name ? "" : "Please enter your name.");
  const okEmail = setError("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Please enter a valid email address.");
  const okMsg = setError("msg", msg.length >= 10 ? "" : "Please write at least 10 characters.");

  if (okName && okEmail && okMsg) {
    note.textContent = `Thanks, ${name}! (Demo only – no message was sent.)`;
    form.reset();
  } else {
    note.textContent = "";
  }
});
