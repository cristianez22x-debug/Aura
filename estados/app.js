"use strict";

const W = 1080, H = 1920;
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const PHRASES = {
  noche: [
    "La noche también trabaja: sueña por nosotros.",
    "Mientras la ciudad duerme, yo sigo creando.",
    "Hay silencios que solo la madrugada entiende.",
    "Turno noche, corazón despierto.",
    "Las estrellas no compiten: cada una brilla a su hora.",
    "A las 3 a.m. las ideas dicen la verdad.",
  ],
  amor: [
    "Te pienso en voz baja, para que el mundo no se entere.",
    "Tu risa es mi lugar favorito.",
    "Amar es quedarse cuando todo invita a irse.",
    "Entre tanta gente, mis ojos te buscan a vos.",
    "Sos el mensaje que siempre quiero recibir.",
    "Contigo, hasta el silencio conversa.",
  ],
  duelo: [
    "Sigo aquí, aunque duela.",
    "Hay ausencias que se sientan a la mesa.",
    "Llorar también es una forma de recordar.",
    "No te fuiste del todo: quedaste en todo.",
    "El tiempo no cura, enseña a cargar.",
    "Te extraño en presente.",
  ],
  motivacion: [
    "Rompo el hielo, veo la luz.",
    "No nací para rendirme en silencio.",
    "Paso a paso también se llega lejos.",
    "Mi única competencia es quien fui ayer.",
    "Lo difícil también se entrena.",
    "Si nadie cree, empiezo yo.",
  ],
  humor: [
    "Mi billetera y yo tenemos una relación tóxica: nunca me da nada.",
    "Dormí 8 horas… en total, esta semana.",
    "Soy adulto: pago cuentas y finjo que entiendo todo.",
    "Mi superpoder es llegar tarde incluso saliendo temprano.",
    "El lunes debería ser opcional.",
    "Tengo todo bajo control. Menos todo.",
  ],
  musica: [
    "Hay canciones que nos conocen mejor que la gente.",
    "Subí el volumen, bajá el mundo.",
    "Mi vida tiene banda sonora propia.",
    "Una buena canción arregla lo que las palabras no.",
    "Escucho música para no escuchar mis pensamientos.",
    "Cada tema guarda una versión de mí.",
  ],
};

const THEMES = [
  { id: "hielo", name: "Hielo", stops: ["#0a1a33", "#14406e", "#7fb4d8"], text: "#eef6ff", accent: "#e8b34b", deco: "snow" },
  { id: "amanecer", name: "Amanecer", stops: ["#2b1a3e", "#8e3a5b", "#e8975a"], text: "#fff6ec", accent: "#ffd98a", deco: "stars" },
  { id: "lluvia", name: "Lluvia", stops: ["#141c26", "#2c3e50", "#5d7a94"], text: "#eef4f8", accent: "#a8d8ea", deco: "rain" },
  { id: "neon", name: "Neón", stops: ["#12002e", "#3a0a6e", "#b5179e"], text: "#ffeaff", accent: "#4cc9f0", deco: "stars" },
  { id: "bosque", name: "Bosque", stops: ["#0b2118", "#17452f", "#3f7d53"], text: "#f0f7ee", accent: "#e8d28a", deco: "snow" },
  { id: "fuego", name: "Fuego", stops: ["#20060a", "#6e1423", "#d95d39"], text: "#fff3e8", accent: "#ffc857", deco: "embers" },
  { id: "papel", name: "Papel", stops: ["#f4ead8", "#eaddc2", "#dcc9a3"], text: "#2e2a24", accent: "#a8642c", deco: "none" },
  { id: "medianoche", name: "Medianoche", stops: ["#05060f", "#10142e", "#232a52"], text: "#eceeff", accent: "#e8b34b", deco: "stars" },
];

const FONTS = {
  gotica: { family: 'Georgia, "Times New Roman", serif', weight: "600", transform: (t) => t, spacing: 0 },
  industrial: { family: '"Arial Narrow", Arial, sans-serif', weight: "700", transform: (t) => t.toUpperCase(), spacing: 6 },
  manuscrita: { family: '"Segoe Script", "Brush Script MT", cursive', weight: "500", transform: (t) => t, spacing: 0 },
  minimal: { family: 'system-ui, "Segoe UI", Roboto, sans-serif', weight: "300", transform: (t) => t, spacing: 1 },
};

const state = {
  theme: THEMES[0],
  photo: null,
  seed: 7,
};

const $ = (id) => document.getElementById(id);
const els = {
  phrase: $("phrase"), mood: $("mood"), font: $("font"), position: $("position"),
  size: $("size"), signature: $("signature"), photo: $("photo"), clearPhoto: $("clearPhoto"),
};

// Theme swatches
const themesBox = $("themes");
for (const theme of THEMES) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "swatch";
  b.title = theme.name;
  b.setAttribute("role", "radio");
  b.setAttribute("aria-label", theme.name);
  b.setAttribute("aria-checked", theme === state.theme ? "true" : "false");
  b.style.background = `linear-gradient(160deg, ${theme.stops.join(", ")})`;
  b.addEventListener("click", () => {
    state.theme = theme;
    state.seed = Math.floor(Math.random() * 100000);
    for (const s of themesBox.children) s.setAttribute("aria-checked", s === b ? "true" : "false");
    save(); draw();
  });
  themesBox.appendChild(b);
}

// Deterministic pseudo-random for decorations
function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function drawBackground() {
  const t = state.theme;
  if (state.photo) {
    const img = state.photo;
    const scale = Math.max(W / img.width, H / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.fillStyle = "rgba(5,8,20,0.45)";
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
  g.addColorStop(0, t.stops[0]);
  g.addColorStop(0.55, t.stops[1]);
  g.addColorStop(1, t.stops[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Soft glow
  const glow = ctx.createRadialGradient(W * 0.78, H * 0.16, 40, W * 0.78, H * 0.16, 620);
  glow.addColorStop(0, "rgba(255,255,255,0.28)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const rand = rng(state.seed + t.id.length * 131);
  if (t.deco === "stars" || t.deco === "snow" || t.deco === "embers") {
    for (let i = 0; i < 160; i++) {
      const x = rand() * W, y = rand() * H, r = 1 + rand() * 3.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = t.deco === "embers"
        ? `rgba(255,${150 + Math.floor(rand() * 80)},60,${0.25 + rand() * 0.6})`
        : `rgba(255,255,255,${0.2 + rand() * 0.75})`;
      ctx.fill();
    }
  } else if (t.deco === "rain") {
    ctx.strokeStyle = "rgba(210,230,245,0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 130; i++) {
      const x = rand() * W, y = rand() * H, len = 26 + rand() * 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.18, y + len);
      ctx.stroke();
    }
  }

  // Vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function wrapText(text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function draw() {
  const t = state.theme;
  const font = FONTS[els.font.value];
  drawBackground();

  const raw = els.phrase.value.trim() || "Tu frase acá";
  const text = font.transform(raw);
  const base = 92 * (Number(els.size.value) / 100);
  const maxWidth = W - 180;

  // Shrink until it fits in at most 7 lines
  let size = base, lines = [];
  for (; size >= 44; size -= 4) {
    ctx.font = `${font.weight} ${size}px ${font.family}`;
    try { ctx.letterSpacing = `${font.spacing}px`; } catch (e) { /* older browsers */ }
    lines = wrapText(text, maxWidth);
    if (lines.length <= 7) break;
  }

  const lineHeight = size * 1.28;
  const blockH = lines.length * lineHeight;
  const pos = els.position.value;
  const centerY = pos === "arriba" ? H * 0.30 : pos === "abajo" ? H * 0.72 : H * 0.50;
  let y = centerY - blockH / 2 + size * 0.85;

  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = state.photo || t.id !== "papel" ? 18 : 0;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = state.photo ? "#ffffff" : t.text;
  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += lineHeight;
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  try { ctx.letterSpacing = "0px"; } catch (e) { /* ignore */ }

  // Accent rule under the phrase
  const ruleY = centerY + blockH / 2 + 56;
  ctx.fillStyle = t.accent;
  ctx.fillRect(W / 2 - 70, ruleY, 140, 5);

  // Signature
  const sig = els.signature.value.trim();
  if (sig) {
    ctx.font = `500 44px ${FONTS.minimal.family}`;
    ctx.fillStyle = state.photo ? "rgba(255,255,255,0.92)" : t.text;
    ctx.globalAlpha = 0.9;
    ctx.fillText(sig, W / 2, H - 130);
    ctx.globalAlpha = 1;
  }

  // Brand mark
  ctx.font = `italic 600 36px ${FONTS.gotica.family}`;
  ctx.fillStyle = t.accent;
  ctx.globalAlpha = 0.95;
  ctx.fillText("✨ Estados con alma", W / 2, 110);
  ctx.globalAlpha = 1;
}

function save() {
  try {
    localStorage.setItem("estados-con-alma", JSON.stringify({
      phrase: els.phrase.value, mood: els.mood.value, font: els.font.value,
      position: els.position.value, size: els.size.value,
      signature: els.signature.value, themeId: state.theme.id,
    }));
  } catch (e) { /* storage unavailable */ }
}

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem("estados-con-alma") || "null");
    if (!data) return;
    if (data.phrase) els.phrase.value = data.phrase;
    if (data.mood) els.mood.value = data.mood;
    if (data.font) els.font.value = data.font;
    if (data.position) els.position.value = data.position;
    if (data.size) els.size.value = data.size;
    if (data.signature) els.signature.value = data.signature;
    const theme = THEMES.find((x) => x.id === data.themeId);
    if (theme) {
      state.theme = theme;
      [...themesBox.children].forEach((s, i) =>
        s.setAttribute("aria-checked", THEMES[i] === theme ? "true" : "false"));
    }
  } catch (e) { /* ignore */ }
}

for (const el of [els.phrase, els.font, els.position, els.size, els.signature]) {
  el.addEventListener("input", () => { save(); draw(); });
}
els.mood.addEventListener("change", save);

$("randomPhrase").addEventListener("click", () => {
  const bank = PHRASES[els.mood.value] || PHRASES.noche;
  let next = bank[Math.floor(Math.random() * bank.length)];
  if (bank.length > 1) {
    while (next === els.phrase.value.trim()) {
      next = bank[Math.floor(Math.random() * bank.length)];
    }
  }
  els.phrase.value = next;
  save(); draw();
});

els.photo.addEventListener("change", () => {
  const file = els.photo.files && els.photo.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    state.photo = img;
    els.clearPhoto.classList.remove("hidden");
    draw();
  };
  img.src = url;
});

els.clearPhoto.addEventListener("click", () => {
  state.photo = null;
  els.photo.value = "";
  els.clearPhoto.classList.add("hidden");
  draw();
});

$("download").addEventListener("click", () => {
  draw();
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "estado-con-alma.jpg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, "image/jpeg", 0.92);
});

$("copyPhrase").addEventListener("click", async (ev) => {
  try {
    await navigator.clipboard.writeText(els.phrase.value.trim());
    ev.target.textContent = "¡Copiada! ✓";
    setTimeout(() => { ev.target.textContent = "Copiar frase"; }, 1800);
  } catch (e) { /* clipboard unavailable */ }
});

restore();
draw();
