"use strict";

// Demo library for the Nexo desktop prototype. The real app will detect
// installed games from Steam, Epic, GOG, Xbox and more on Windows.
const GAMES = [
  { name: "Hades II", platforms: ["Steam"], genre: "Roguelike", hours: 42, status: "jugando", last: "Hoy", fav: true, hue: ["#3a0a6e", "#b5179e"], desc: "Descendé al inframundo como la Princesa de los Muertos." },
  { name: "Elden Ring", platforms: ["Steam"], genre: "Acción RPG", hours: 118, status: "jugando", last: "Ayer", fav: true, hue: ["#2b2110", "#c9a227"], desc: "Levantate, Sinluz, y reclamá el Anillo de Elden." },
  { name: "Fortnite", platforms: ["Epic"], genre: "Battle Royale", hours: 260, status: "jugando", last: "Hoy", fav: false, hue: ["#123a8e", "#4cc9f0"], desc: "Construí, peleá y sé el último en pie." },
  { name: "The Witcher 3", platforms: ["GOG", "Steam"], genre: "RPG", hours: 96, status: "terminado", last: "Marzo", fav: true, hue: ["#0b2118", "#3f7d53"], desc: "Geralt de Rivia busca a la niña de la profecía." },
  { name: "Stardew Valley", platforms: ["Steam"], genre: "Simulación", hours: 74, status: "jugando", last: "Hace 3 días", fav: false, hue: ["#17452f", "#e8d28a"], desc: "Tu granja, tu pueblo, tu ritmo." },
  { name: "Alan Wake 2", platforms: ["Epic"], genre: "Terror", hours: 9, status: "pendiente", last: "—", fav: false, hue: ["#05060f", "#5d7a94"], desc: "Un escritor atrapado en su propia historia oscura." },
  { name: "Diablo IV", platforms: ["Battle.net"], genre: "ARPG", hours: 57, status: "jugando", last: "Hace 2 días", fav: false, hue: ["#20060a", "#d95d39"], desc: "Santuario te necesita contra Lilith." },
  { name: "Valorant", platforms: ["Riot"], genre: "Shooter táctico", hours: 183, status: "jugando", last: "Ayer", fav: false, hue: ["#6e1423", "#ff4655"], desc: "Precisión, agentes y rondas al límite." },
  { name: "Hollow Knight", platforms: ["Steam", "GOG"], genre: "Metroidvania", hours: 38, status: "terminado", last: "Enero", fav: true, hue: ["#10142e", "#7fb4d8"], desc: "Explorá las ruinas de Hallownest." },
  { name: "Forza Horizon 5", platforms: ["Xbox"], genre: "Carreras", hours: 31, status: "pendiente", last: "—", fav: false, hue: ["#8e3a5b", "#e8975a"], desc: "El festival de carreras definitivo en México." },
  { name: "Cyberpunk 2077", platforms: ["GOG"], genre: "RPG", hours: 64, status: "jugando", last: "Hace 5 días", fav: false, hue: ["#3a2a00", "#fcee0a"], desc: "Night City nunca duerme." },
  { name: "Celeste", platforms: ["itch.io", "Steam"], genre: "Plataformas", hours: 14, status: "terminado", last: "Febrero", fav: false, hue: ["#14406e", "#e897b0"], desc: "Escalá la montaña, enfrentá tus miedos." },
];

const $ = (id) => document.getElementById(id);
const state = { view: "inicio", platform: "", query: "", status: "", current: null };

const platforms = [...new Set(GAMES.flatMap((g) => g.platforms))];
const filtersBox = $("platformFilters");
for (const p of ["Todas", ...platforms]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip" + (p === "Todas" ? " active" : "");
  b.textContent = p;
  b.addEventListener("click", () => {
    state.platform = p === "Todas" ? "" : p;
    for (const c of filtersBox.children) c.classList.toggle("active", c === b);
    render();
  });
  filtersBox.appendChild(b);
}

function coverStyle(g) {
  return `background:linear-gradient(160deg, ${g.hue[0]}, ${g.hue[1]})`;
}

function card(g, wide) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "card";
  b.innerHTML = `
    <div class="cover" style="${coverStyle(g)}">${g.name}</div>
    <div class="card-body">
      <div class="name">${g.fav ? "⭐ " : ""}${g.name}</div>
      <p class="meta">${g.platforms.map((p) => `<span class="badge">${p}</span>`).join("")}</p>
      <p class="meta">${g.genre} · ${g.hours} h · ${g.status}</p>
      ${wide ? `<p class="meta">Última vez: ${g.last}</p>` : ""}
    </div>`;
  b.addEventListener("click", () => openGame(g));
  return b;
}

function filtered() {
  return GAMES.filter((g) =>
    (!state.platform || g.platforms.includes(state.platform)) &&
    (!state.status || g.status === state.status) &&
    (!state.query || g.name.toLowerCase().includes(state.query)) &&
    (state.view !== "favoritos" || g.fav));
}

function render() {
  const list = filtered();
  const grid = $("grid");
  grid.innerHTML = "";
  for (const g of list) grid.appendChild(card(g, false));
  $("empty").classList.toggle("hidden", list.length > 0);
  $("gridTitle").textContent =
    state.view === "favoritos" ? "⭐ Tus favoritos" :
    state.platform ? `Juegos de ${state.platform}` : "Tu biblioteca";

  const cont = $("continueRow");
  cont.innerHTML = "";
  const recent = GAMES.filter((g) => g.status === "jugando").slice(0, 3);
  for (const g of recent) cont.appendChild(card(g, true));
  $("continueSection").classList.toggle("hidden", state.view !== "inicio");
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 3200);
}

function openGame(g) {
  state.current = g;
  $("modalCover").style.cssText = coverStyle(g);
  $("modalCover").textContent = g.name;
  $("modalTitle").textContent = g.name;
  $("modalMeta").textContent = `${g.genre} · ${g.hours} horas · ${g.status} · Última vez: ${g.last}`;
  $("modalDesc").textContent = g.desc;
  $("modalSources").textContent =
    `Lo tenés en: ${g.platforms.join(" y ")}. Nexo lo lanzará desde ${g.platforms[0]}.`;
  $("modalFav").textContent = g.fav ? "⭐ En favoritos" : "☆ Agregar a favoritos";
  $("modal").classList.remove("hidden");
}

$("modalClose").addEventListener("click", () => $("modal").classList.add("hidden"));
$("modal").addEventListener("click", (e) => {
  if (e.target === $("modal")) $("modal").classList.add("hidden");
});
$("modalPlay").addEventListener("click", () => {
  const g = state.current;
  toast(`▶ En la app de escritorio, Nexo lanzaría ${g.name} desde ${g.platforms[0]}.`);
});
$("modalFav").addEventListener("click", () => {
  const g = state.current;
  g.fav = !g.fav;
  openGame(g);
  render();
});

for (const nav of document.querySelectorAll(".nav")) {
  nav.addEventListener("click", () => {
    state.view = nav.dataset.view;
    for (const n of document.querySelectorAll(".nav")) n.classList.toggle("active", n === nav);
    render();
  });
}
$("search").addEventListener("input", (e) => { state.query = e.target.value.trim().toLowerCase(); render(); });
$("statusFilter").addEventListener("change", (e) => { state.status = e.target.value; render(); });

render();
