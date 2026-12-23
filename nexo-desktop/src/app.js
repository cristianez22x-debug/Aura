"use strict";

// Demo library for the Nexo desktop prototype. The real app will detect
// installed games from Steam, Epic, GOG, Xbox and more on Windows.
const GAMES = [
  { name: "Hades II", appid: 1145350, platforms: ["Steam"], genre: "Roguelike", hours: 42, status: "jugando", last: "Hoy", fav: true, hue: ["#3a0a6e", "#b5179e"], desc: "Descendé al inframundo como la Princesa de los Muertos." },
  { name: "Elden Ring", appid: 1245620, platforms: ["Steam"], genre: "Acción RPG", hours: 118, status: "jugando", last: "Ayer", fav: true, hue: ["#2b2110", "#c9a227"], desc: "Levantate, Sinluz, y reclamá el Anillo de Elden." },
  { name: "Fortnite", icon: "🚌", cover: "https://cdn2.unrealengine.com/fnbr-42-00-c7s4-hacking-egs-launcher-blade-1200x1600-1200x1600-0138e7df7bb0.jpg", hero: "https://cdn2.unrealengine.com/en-fnferal-34-30-egs-launcher-keyart-blade-2560x1440-2560x1440-7ff3e914a7ff.jpg", platforms: ["Epic"], genre: "Battle Royale", hours: 260, status: "jugando", last: "Hoy", fav: false, hue: ["#123a8e", "#4cc9f0"], desc: "Construí, peleá y sé el último en pie." },
  { name: "The Witcher 3", appid: 292030, platforms: ["GOG", "Steam"], genre: "RPG", hours: 96, status: "terminado", last: "Marzo", fav: true, hue: ["#0b2118", "#3f7d53"], desc: "Geralt de Rivia busca a la niña de la profecía." },
  { name: "Stardew Valley", appid: 413150, platforms: ["Steam"], genre: "Simulación", hours: 74, status: "jugando", last: "Hace 3 días", fav: false, hue: ["#17452f", "#e8d28a"], desc: "Tu granja, tu pueblo, tu ritmo." },
  { name: "Alan Wake 2", icon: "🔦", cover: "https://cdn2.unrealengine.com/egs-alanwake2-remedyentertainment-s2-1200x1600-0ebb9a566b72.jpg", hero: "https://cdn2.unrealengine.com/egs-alanwake2-remedyentertainment-g1c-00-1920x1080-cc2e0448df74.jpg", platforms: ["Epic"], genre: "Terror", hours: 9, status: "pendiente", last: "—", fav: false, hue: ["#05060f", "#5d7a94"], desc: "Un escritor atrapado en su propia historia oscura." },
  // appid only supplies the artwork; the game itself lives on Battle.net.
  { name: "Diablo IV", icon: "🔥", appid: 2344520, platforms: ["Battle.net"], genre: "ARPG", hours: 57, status: "jugando", last: "Hace 2 días", fav: false, hue: ["#20060a", "#d95d39"], desc: "Santuario te necesita contra Lilith." },
  { name: "Valorant", icon: "🎯", cover: "https://store-images.s-microsoft.com/image/apps.52657.13898029070941789.3b9f6846-9549-48fd-86cb-b4ed0bd62a55.99c4eceb-d9fa-4213-a6d1-619bd1ec794b", hero: "https://cmsassets.rgpub.io/sanity/images/dsfx7636/news_live/1df45c78d43a59550f21140bb2ee36627edeac1b-1920x1080.jpg", platforms: ["Riot"], genre: "Shooter táctico", hours: 183, status: "jugando", last: "Ayer", fav: false, hue: ["#6e1423", "#ff4655"], desc: "Precisión, agentes y rondas al límite." },
  { name: "Hollow Knight", appid: 367520, platforms: ["Steam", "GOG"], genre: "Metroidvania", hours: 38, status: "terminado", last: "Enero", fav: true, hue: ["#10142e", "#7fb4d8"], desc: "Explorá las ruinas de Hallownest." },
  { name: "Forza Horizon 5", appid: 1551360, platforms: ["Xbox"], genre: "Carreras", hours: 31, status: "pendiente", last: "—", fav: false, hue: ["#8e3a5b", "#e8975a"], desc: "El festival de carreras definitivo en México." },
  { name: "Cyberpunk 2077", appid: 1091500, platforms: ["GOG"], genre: "RPG", hours: 64, status: "jugando", last: "Hace 5 días", fav: false, hue: ["#3a2a00", "#fcee0a"], desc: "Night City nunca duerme." },
  { name: "Celeste", appid: 504230, platforms: ["itch.io", "Steam"], genre: "Plataformas", hours: 14, status: "terminado", last: "Febrero", fav: false, hue: ["#14406e", "#e897b0"], desc: "Escalá la montaña, enfrentá tus miedos." },
];

// Session length (minutes for a satisfying session) and mood tags per game.
const META = {
  "Hades II": { session: 30, moods: ["adrenalina", "cansado"] },
  "Elden Ring": { session: 90, moods: ["historia", "adrenalina"] },
  "Fortnite": { session: 25, moods: ["competir", "reir", "cansado"] },
  "The Witcher 3": { session: 120, moods: ["historia", "relax"] },
  "Stardew Valley": { session: 40, moods: ["relax", "cansado", "reir"] },
  "Alan Wake 2": { session: 75, moods: ["historia"] },
  "Diablo IV": { session: 45, moods: ["adrenalina", "cansado"] },
  "Valorant": { session: 40, moods: ["competir", "adrenalina"] },
  "Hollow Knight": { session: 60, moods: ["historia", "relax"] },
  "Forza Horizon 5": { session: 30, moods: ["relax", "reir", "cansado"] },
  "Cyberpunk 2077": { session: 90, moods: ["historia"] },
  "Celeste": { session: 35, moods: ["relax", "historia"] },
};
for (const g of GAMES) Object.assign(g, META[g.name] || { session: 60, moods: [] });

const $ = (id) => document.getElementById(id);
const state = { view: "inicio", platform: "", query: "", status: "", current: null };

const filtersBox = $("platformFilters");
function buildFilters() {
  const platforms = [...new Set(GAMES.flatMap((g) => g.platforms))].sort();
  filtersBox.innerHTML = "";
  for (const p of ["Todas", ...platforms]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + ((p === "Todas" && !state.platform) || p === state.platform ? " active" : "");
    b.textContent = p;
    b.addEventListener("click", () => {
      state.platform = p === "Todas" ? "" : p;
      for (const c of filtersBox.children) c.classList.toggle("active", c === b);
      render();
    });
    filtersBox.appendChild(b);
  }
}
buildFilters();

function coverStyle(g) {
  return `background:linear-gradient(160deg, ${g.hue[0]}, ${g.hue[1]})`;
}

function coverURL(g) {
  return g.cover ||
    (g.appid ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/library_600x900.jpg` : "");
}

function heroURL(g) {
  return g.hero ||
    (g.appid ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/library_hero.jpg` : "");
}

function coverHTML(g) {
  const src = coverURL(g);
  if (src) {
    return `<img class="cover-img" loading="lazy" alt="Portada de ${g.name}"
      src="${src}" onerror="this.remove()">`;
  }
  return `<span class="cover-icon">${g.icon || "🎮"}</span><span class="cover-name">${g.name}</span>`;
}

function card(g, wide) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "card";
  b.innerHTML = `
    <div class="cover" style="${coverStyle(g)}">${coverHTML(g)}</div>
    <div class="card-body">
      <div class="name">${g.fav ? "⭐ " : ""}${g.name}</div>
      <p class="meta">${g.platforms.map((p) => `<span class="badge">${p}</span>`).join("")}</p>
      <p class="meta">${g.genre} · ${g.hours} h · ${g.status}</p>
      ${wide ? `<p class="meta">Última vez: ${g.last}</p>` : ""}
    </div>`;
  b.addEventListener("click", () => openGame(g));
  return b;
}

const hiddenGames = new Set(JSON.parse(localStorage.getItem("nexo-hidden") || "[]"));
function gameKey(g) { return (g.name + "|" + (g.launchId || "")).toLowerCase(); }
function updateHiddenBtn() {
  const b = $("showHidden");
  b.classList.toggle("hidden", hiddenGames.size === 0);
  b.textContent = `👁 Mostrar ocultos (${hiddenGames.size})`;
}
function filtered() {
  return GAMES.filter((g) =>
    !hiddenGames.has(gameKey(g)) &&
    (!state.platform || g.platforms.includes(state.platform)) &&
    (!state.status || g.status === state.status) &&
    (!state.query || g.name.toLowerCase().includes(state.query)) &&
    (state.view !== "favoritos" || g.fav));
}

function renderHero() {
  const g = GAMES.find((x) => x.appid && x.status === "jugando") || GAMES[0];
  if (!g) return;
  const hero = $("hero");
  const art = heroURL(g);
  hero.style.backgroundImage = art
    ? `linear-gradient(90deg, rgba(5,7,18,.88) 22%, rgba(5,7,18,.25) 65%, transparent),url(${art})`
    : `linear-gradient(120deg, ${g.hue[0]}, ${g.hue[1]})`;
  hero.innerHTML = `
    <div class="hero-text">
      <p class="hero-kicker">▶ Seguir jugando · ${g.platforms.join(" · ")}</p>
      <h1>${g.name}</h1>
      <p>${g.desc}</p>
      <button class="btn play hero-play" type="button">▶ Jugar ahora</button>
    </div>`;
  hero.querySelector(".hero-play").addEventListener("click", () => openGame(g));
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
  const recent = GAMES.filter((g) => g.status === "jugando" && !hiddenGames.has(gameKey(g))).slice(0, 3);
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
  const hero = heroURL(g);
  $("modalCover").style.cssText = coverStyle(g) + (hero
    ? `;background-image:linear-gradient(180deg,transparent 30%,rgba(0,0,0,.72)),url(${hero});background-size:cover;background-position:center`
    : "");
  $("modalCover").textContent = hero ? "" : `${g.icon || "🎮"} ${g.name}`;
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
$("modalPlay").addEventListener("click", async () => {
  const g = state.current;
  const invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
  if (invoke && g.launchId) {
    try {
      await invoke("launch_game", { platform: g.platforms[0], launchId: g.launchId });
      toast(`▶ Lanzando ${g.name}…`);
    } catch (e) {
      toast(`No se pudo lanzar ${g.name}.`);
    }
  } else {
    toast(`▶ En la app de escritorio, Nexo lanzaría ${g.name} desde ${g.platforms[0]}.`);
  }
});
$("modalHide").addEventListener("click", () => {
  const g = state.current;
  hiddenGames.add(gameKey(g));
  localStorage.setItem("nexo-hidden", JSON.stringify([...hiddenGames]));
  $("modal").classList.add("hidden");
  updateHiddenBtn();
  render();
  toast(`🚫 ${g.name} quedó oculto. Podés traerlo de vuelta desde la barra lateral.`);
});
$("showHidden").addEventListener("click", () => {
  hiddenGames.clear();
  localStorage.removeItem("nexo-hidden");
  updateHiddenBtn();
  render();
  toast("👁 Se muestran todos de nuevo.");
});
updateHiddenBtn();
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


    // --- "¿Qué juego hoy?" recommender ---
const TIMES = [
  { id: 20, label: "20 minutos" },
  { id: 60, label: "1 hora" },
  { id: 150, label: "2 horas o más" },
  { id: 999, label: "Toda la noche 🌙" },
];
const MOODS = [
  { id: "cansado", label: "😴 Cansado post-turno" },
  { id: "historia", label: "📖 Ganas de historia" },
  { id: "adrenalina", label: "⚡ Adrenalina" },
  { id: "relax", label: "🌿 Relax" },
  { id: "competir", label: "🏆 Competir" },
  { id: "reir", label: "😄 Reírme un rato" },
];
const pick = { time: 60, mood: "cansado" };

function chipRow(boxId, items, key) {
  const box = $(boxId);
  for (const item of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (pick[key] === item.id ? " active" : "");
    b.textContent = item.label;
    b.addEventListener("click", () => {
      pick[key] = item.id;
      for (const c of box.children) c.classList.toggle("active", c === b);
    });
    box.appendChild(b);
  }
}
chipRow("timeChips", TIMES, "time");
chipRow("moodChips", MOODS, "mood");

function score(g) {
  let s = 0;
  const reasons = [];
  if (g.moods.includes(pick.mood)) { s += 50; reasons.push("encaja con tu ánimo"); }
  if (g.session <= pick.time) { s += 30; reasons.push(`sesión de ~${g.session} min, entra en tu tiempo`); }
  else if (g.session <= pick.time * 1.6) { s += 8; reasons.push("un poco largo, pero vale la pena"); }
  else { s -= 25; }
  if (g.status === "jugando") { s += 14; reasons.push("ya lo venís jugando"); }
  if (g.status === "pendiente") { s += 6; reasons.push("lo tenés pendiente, buen momento para empezarlo"); }
  if (g.fav) { s += 8; reasons.push("es de tus favoritos"); }
  if (pick.mood === "cansado" && g.session > 75) s -= 20;
  return { s, reason: reasons.slice(0, 2).join(" · ") };
}

$("pickBtn").addEventListener("click", () => {
  const ranked = GAMES.filter((g) => !hiddenGames.has(gameKey(g)))
    .map((g) => ({ g, ...score(g) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);
  const box = $("picks");
  box.innerHTML = "";
  ranked.forEach(({ g, reason }, i) => {
    const c = card(g, true);
    const r = document.createElement("p");
    r.className = "reason";
    r.textContent = `${i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"} ${reason}`;
    c.querySelector(".card-body").appendChild(r);
    box.appendChild(c);
  });
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

renderHero();
render();


// --- Desktop bridge (Tauri): replace the demo library with real installed games ---
const invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke;
function loadFound(found) {
  if (!found || !found.length) {
    toast("Nexo no encontró juegos instalados todavía.");
    return;
  }
  const HUES = {
    Steam: ["#10233f", "#2a6db0"], Epic: ["#1a1a1a", "#555"], GOG: ["#2a0a3a", "#8e44ad"],
    Ubisoft: ["#062a3a", "#1abc9c"], EA: ["#3a0a0a", "#e74c3c"], "Battle.net": ["#0a1a3a", "#00aeff"],
    Riot: ["#3a0a12", "#ff4655"], Xbox: ["#0a2a12", "#52b043"], Local: ["#2a2110", "#c9a227"],
  };
  GAMES.length = 0;
  for (const g of found) {
    GAMES.push({
      name: g.name, platforms: [g.platform], appid: g.appid || undefined,
      launchId: g.launch_id, genre: "—", hours: 0, status: "pendiente",
      last: "—", fav: false, hue: HUES[g.platform] || ["#141830", "#2a3060"],
      desc: g.install_path ? `Instalado en ${g.install_path}` : `Instalado desde ${g.platform}.`,
      session: 60, moods: [],
    });
  }
  state.platform = "";
  buildFilters();
  renderHero(); render();
  const counts = {};
  for (const g of found) counts[g.platform] = (counts[g.platform] || 0) + 1;
  const detail = Object.entries(counts).map(([p, n]) => `${p} ${n}`).join(" · ");
  toast(`⬡ Nexo encontró ${found.length} juegos: ${detail}`);
}
(async () => {
  if (!invoke) return;
  try {
    loadFound(await invoke("scan_games"));
  } catch (e) {
    toast("No se pudo escanear tu biblioteca.");
  }
})();
$("addFolder").addEventListener("click", async () => {
  if (!invoke) { toast("En la app de escritorio podés agregar carpetas de cualquier disco."); return; }
  try {
    toast("Elegí la carpeta donde tenés tus juegos…");
    loadFound(await invoke("add_scan_folder"));
  } catch (e) {
    if (String(e) !== "cancelado") toast("No se pudo agregar la carpeta.");
  }
});
