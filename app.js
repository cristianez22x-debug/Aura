const $ = (id) => document.getElementById(id);
const fields = ["title", "artist", "genre", "duration", "metaphor", "style", "lyrics"];
let current = null;
let audioBoundaries = null; // cortes de acto detectados desde el audio, en segundos

const DEMO = {
  title: "Beneath the Ice",
  artist: "",
  genre: "Dark pop gótico industrial, dúo femenino/masculino",
  duration: 244,
  metaphor: "Una mujer atrapada bajo un lago congelado; una sombra masculina la quiere mantener abajo y ella rompe el hielo al amanecer",
  style: "Cinematográfico 16:9, azul profundo desaturado que pasa al dorado/rosa del amanecer, protagonista de pelo largo castaño oscuro y suéter crema",
  lyrics: "Intro: piano y cuerdas, ella suspendida bajo el hielo.\nVerso: las luces se apagan, el departamento frío y el espejo empañado.\nEstribillo: estoy bajo el hielo, puedo ver la luz.\nDuelo: él dice quédate bajo el hielo, ella responde voy a romper el hielo.\nPuente: una grieta, un rayo de luz y una mano que entra.\nFinal: rompe la superficie al amanecer. Sigo aquí."
};

const SECTIONS = [
  { name: "Intro — El mundo", ratio: 0.15, shot: "Plano de apertura que presenta la metáfora visual y al personaje en su punto más bajo. Cámara lenta, sin diálogo." },
  { name: "Verso — La herida", ratio: 0.20, shot: "El contraste íntimo: el espacio cotidiano frío, los recuerdos y lo que se perdió. Primeros planos y detalles." },
  { name: "Estribillo — El conflicto", ratio: 0.20, shot: "La emoción central en su forma más visual. El personaje intenta salir y la fuerza que lo retiene aparece." },
  { name: "Duelo / Puente — El quiebre", ratio: 0.25, shot: "Confrontación y punto de giro: una grieta, una luz, una decisión. La escena más memorable del video." },
  { name: "Final — La salida", ratio: 0.20, shot: "Resolución luminosa: el personaje emerge cambiado. Pull-back amplio y tarjeta final con el título." }
];

const CHECKS = [
  "Aprobar el look: keyframes de apertura, conflicto y final",
  "Generar las escenas del storyboard",
  "Montar el videoclip completo sobre el tema",
  "Subtítulos en el idioma de tu audiencia + archivo .srt",
  "Teaser vertical 9:16 para Reels / TikTok / Shorts",
  "Portada de YouTube 1280×720 (sin spoilear el final)",
  "Título, descripción con capítulos y tags",
  "Comentario fijado y texto para redes",
  "Revisar la declaración de contenido generado con IA al subir",
  "Publicar y compartir con alguien que lo necesite"
];

function fmt(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

function readForm() {
  const data = {};
  for (const f of fields) data[f] = $(f).value.trim();
  data.duration = Number(data.duration) || 240;
  return data;
}

function fillForm(data) {
  for (const f of fields) $(f).value = data[f] ?? "";
}

function buildPlan(data) {
  const useAudio = audioBoundaries && Math.abs(audioBoundaries.at(-1) - data.duration) < 3;
  let cursor = 0;
  const scenes = SECTIONS.map((s, i) => {
    const start = useAudio ? audioBoundaries[i] : cursor;
    const len = useAudio
      ? audioBoundaries[i + 1] - audioBoundaries[i]
      : i === SECTIONS.length - 1 ? data.duration - cursor : data.duration * s.ratio;
    cursor = start + len;
    return {
      ...s,
      start,
      end: cursor,
      prompt: `${data.style || "Cinematográfico 16:9"}. Metáfora: ${data.metaphor || data.title}. Escena: ${s.shot} Clima musical: ${data.genre || "emotivo"}. Sin texto, sin logos, sin subtítulos quemados.`
    };
  });
  const artist = data.artist ? ` — ${data.artist}` : "";
  const chapters = scenes.map((s) => `${fmt(s.start)} ${s.name}`).join("\n");
  const pack = `TÍTULO
${data.title}${artist} | Videoclip oficial

DESCRIPCIÓN
${data.metaphor || data.title}

Videoclip oficial de “${data.title}”${artist}. ${data.genre ? `Clima: ${data.genre}.` : ""}
Escuchalo con auriculares.

Capítulos:
${chapters}

Si este tema te llegó, compartilo con alguien que lo necesite.

TAGS
${data.title.toLowerCase()}, videoclip oficial, official music video, ${(data.genre || "música independiente").toLowerCase()}, música independiente, nuevo tema`;
  return { data, scenes, pack };
}

function render(plan) {
  current = plan;
  $("scenes").innerHTML = plan.scenes.map((s) => `
    <article class="scene">
      <p class="time">${fmt(s.start)}–${fmt(s.end)}</p>
      <h3>${s.name}</h3>
      <p>${s.shot}</p>
      <code>${s.prompt}</code>
    </article>`).join("");
  $("pack").textContent = plan.pack;

  const saved = JSON.parse(localStorage.getItem("aura-checks") || "[]");
  $("checklist").innerHTML = CHECKS.map((c, i) => `
    <li><label><input type="checkbox" data-i="${i}" ${saved.includes(i) ? "checked" : ""}> ${c}</label></li>`).join("");
  updateProgress();

  for (const id of ["storyboardCard", "packCard", "checkCard"]) $(id).hidden = false;
  $("storyboardCard").scrollIntoView({ behavior: "smooth" });
}

function updateProgress() {
  const boxes = [...document.querySelectorAll("#checklist input")];
  const done = boxes.filter((b) => b.checked).length;
  $("progress").textContent = `${done}/${boxes.length} listo`;
  localStorage.setItem("aura-checks", JSON.stringify(boxes.filter((b) => b.checked).map((b) => Number(b.dataset.i))));
}

$("songForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = readForm();
  localStorage.setItem("aura-project", JSON.stringify(data));
  $("savedNote").textContent = "Proyecto guardado en este navegador.";
  render(buildPlan(data));
});

const DEMO_SUBS = `[Ella] Las luces se apagan, el silencio me envuelve,
[Ella] Estoy bajo el hielo, puedo ver la luz,
[Ella] pero no puedo romper la superficie.
[Él] QUÉDATE BAJO EL HIELO…
[Ella] ¡No! Voy a romper el hielo,
[Ella] aunque me sangren las manos, voy a respirar.
[Final] Rompo el hielo, veo la luz,
[Final] la sombra cede, ya no soy tuya.
[Ella] Sigo aquí…`;

$("demoBtn").addEventListener("click", () => {
  fillForm(DEMO);
  $("subsInput").value = DEMO_SUBS;
  $("thumbHook").value = "ROMPO EL HIELO";
  drawThumb();
  render(buildPlan({ ...DEMO }));
});

$("newBtn").addEventListener("click", () => {
  fillForm({ duration: 240 });
  localStorage.removeItem("aura-project");
  localStorage.removeItem("aura-checks");
  for (const id of ["storyboardCard", "packCard", "checkCard"]) $(id).hidden = true;
  $("title").focus();
});

$("checklist").addEventListener("change", updateProgress);

async function copyText(text, btn) {
  await navigator.clipboard.writeText(text);
  const old = btn.textContent;
  btn.textContent = "¡Copiado!";
  setTimeout(() => { btn.textContent = old; }, 1600);
}

$("copyPrompts").addEventListener("click", (e) => {
  if (!current) return;
  copyText(current.scenes.map((s) => `${fmt(s.start)}–${fmt(s.end)} ${s.name}\n${s.prompt}`).join("\n\n"), e.target);
});

$("copyPack").addEventListener("click", (e) => {
  if (current) copyText(current.pack, e.target);
});

$("exportBtn").addEventListener("click", () => {
  if (!current) return;
  const { data, scenes, pack } = current;
  const md = `# ${data.title} — Plan de lanzamiento Aura Studio\n\n- Artista: ${data.artist || "—"}\n- Género/clima: ${data.genre || "—"}\n- Duración: ${fmt(data.duration)}\n- Metáfora: ${data.metaphor || "—"}\n- Estilo: ${data.style || "—"}\n\n## Storyboard y prompts\n\n${scenes.map((s) => `### ${fmt(s.start)}–${fmt(s.end)} · ${s.name}\n${s.shot}\n\nPrompt: ${s.prompt}`).join("\n\n")}\n\n## Pack de YouTube\n\n${pack}\n\n## Checklist\n\n${CHECKS.map((c) => `- [ ] ${c}`).join("\n")}\n`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
  a.download = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-aura-studio.md`;
  a.click();
  URL.revokeObjectURL(a.href);
});

// --- Subida y análisis de audio (100% en el navegador) ---
function analyzeAudio(buffer) {
  const ch = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const seconds = Math.floor(buffer.duration);
  const energy = [];
  for (let s = 0; s < seconds; s++) {
    let sum = 0;
    const from = s * sr;
    const step = Math.max(1, Math.floor(sr / 200));
    let n = 0;
    for (let i = from; i < from + sr && i < ch.length; i += step) { sum += ch[i] * ch[i]; n++; }
    energy.push(Math.sqrt(sum / Math.max(1, n)));
  }
  // Suavizado de 5 segundos
  const smooth = energy.map((_, i) => {
    const w = energy.slice(Math.max(0, i - 2), i + 3);
    return w.reduce((a, b) => a + b, 0) / w.length;
  });
  // Cortes: mayores cambios de energía, separados por al menos 12 s,
  // buscando uno en cada ventana ideal según las proporciones de acto.
  const ideals = [0.15, 0.35, 0.55, 0.80].map((r) => r * seconds);
  const cuts = [0];
  for (const ideal of ideals) {
    let best = Math.round(ideal), bestScore = -1;
    for (let s = Math.max(cuts.at(-1) + 12, Math.round(ideal - seconds * 0.12));
         s < Math.min(seconds - 10, ideal + seconds * 0.12); s++) {
      const score = Math.abs((smooth[s + 3] || 0) - (smooth[s - 3] || 0));
      if (score > bestScore) { bestScore = score; best = s; }
    }
    cuts.push(best);
  }
  cuts.push(seconds);
  return { energy: smooth, cuts };
}

function drawWave(energy, cuts) {
  const canvas = $("wave");
  canvas.hidden = false;
  const ctx = canvas.getContext("2d");
  const { width: W, height: H } = canvas;
  ctx.clearRect(0, 0, W, H);
  const max = Math.max(...energy, 0.001);
  const barW = W / energy.length;
  energy.forEach((e, i) => {
    const h = Math.max(2, (e / max) * (H - 24));
    ctx.fillStyle = "#9fd8ff";
    ctx.fillRect(i * barW, (H - h) / 2, Math.max(1, barW - 1), h);
  });
  ctx.fillStyle = "#ffc95c";
  ctx.font = "bold 13px Arial";
  cuts.slice(1, -1).forEach((c, i) => {
    const x = (c / energy.length) * W;
    ctx.fillRect(x, 0, 2, H);
    ctx.fillText(`Acto ${i + 2} · ${fmt(c)}`, Math.min(x + 6, W - 110), 18);
  });
}

$("audioFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  $("audioInfo").textContent = `Analizando “${file.name}”…`;
  try {
    const url = URL.createObjectURL(file);
    const player = $("player");
    player.src = url;
    player.hidden = false;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    const { energy, cuts } = analyzeAudio(buffer);
    audioBoundaries = cuts;
    $("duration").value = Math.round(buffer.duration);
    if (!$("title").value) $("title").value = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    drawWave(energy, cuts);
    $("audioInfo").textContent =
      `Listo: ${fmt(buffer.duration)} · cortes de acto propuestos en ${cuts.slice(1, -1).map(fmt).join(", ")}. ` +
      `Completá la metáfora y el estilo, y generá el plan: el storyboard va a usar estos tiempos reales.`;
  } catch (err) {
    $("audioInfo").textContent = "No pude leer ese archivo de audio. Probá con MP3, WAV o M4A.";
  }
});

// --- Generador de subtítulos .srt / .ass ---
let generatedSubs = null;

function srtTime(sec) {
  sec = Math.max(0, sec);
  const ms = Math.round((sec % 1) * 1000);
  const s = Math.floor(sec);
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}
function assTime(sec) {
  sec = Math.max(0, sec);
  const cs = Math.round((sec % 1) * 100);
  const s = Math.floor(sec);
  return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function parseSubs() {
  const duration = Number($("duration").value) || 240;
  const startAt = Number($("subsStart").value) || 0;
  const endAt = Number($("subsEnd").value) > 0 ? Number($("subsEnd").value) : duration - 4;
  const lines = $("subsInput").value.split("\n").map((l) => l.trim()).filter(Boolean);
  const items = lines.map((line) => {
    let voice = "Ella", time = null, text = line;
    const timeMatch = text.match(/^\[(\d{1,2}):(\d{2})\]\s*/);
    if (timeMatch) { time = Number(timeMatch[1]) * 60 + Number(timeMatch[2]); text = text.slice(timeMatch[0].length); }
    const voiceMatch = text.match(/^\[(Ella|Él|El|Final|Dúo|Duo)\]\s*/i);
    if (voiceMatch) {
      voice = /final/i.test(voiceMatch[1]) ? "Final" : /^(él|el)$/i.test(voiceMatch[1]) ? "Él" : "Ella";
      text = text.slice(voiceMatch[0].length);
    }
    return { voice, time, text };
  });
  // Repartir las líneas sin tiempo entre startAt y endAt, en orden.
  const untimed = items.filter((i) => i.time === null);
  const span = Math.max(untimed.length * 2, endAt - startAt);
  untimed.forEach((item, i) => { item.time = startAt + (span / Math.max(1, untimed.length)) * i; });
  items.sort((a, b) => a.time - b.time);
  items.forEach((item, i) => {
    const next = items[i + 1]?.time ?? endAt;
    item.end = Math.min(item.time + 6, Math.max(item.time + 1.2, next - 0.15));
  });
  return items;
}

function buildSrt(items) {
  return items.map((it, i) => `${i + 1}\n${srtTime(it.time)} --> ${srtTime(it.end)}\n${it.text}\n`).join("\n");
}

function buildAss(items, title) {
  const head = `[Script Info]
Title: ${title || "Aura Studio"} — Subtítulos
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Ella,Noto Serif,44,&H00FFF4E0,&H000000FF,&H00100804,&H64000000,-1,0,0,0,100,100,0,0,1,2.5,1,2,60,60,54,1
Style: El,Noto Sans Display ExtraCondensed,46,&H00D8E8F0,&H000000FF,&H00100804,&H64000000,-1,0,0,0,100,100,3,0,1,2.5,1,2,60,60,54,1
Style: Final,Noto Serif,48,&H005CC9FF,&H000000FF,&H00100804,&H64000000,-1,0,0,0,100,100,0,0,1,2.5,1,2,60,60,54,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const styleOf = { "Ella": "Ella", "Él": "El", "Final": "Final" };
  return head + items.map((it) =>
    `Dialogue: 0,${assTime(it.time)},${assTime(it.end)},${styleOf[it.voice]},,0,0,0,,${it.voice === "Él" ? it.text.toUpperCase() : it.text}`
  ).join("\n") + "\n";
}

function download(name, content, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

$("genSubs").addEventListener("click", () => {
  const items = parseSubs();
  if (!items.length) { $("subsPreview").hidden = false; $("subsPreview").textContent = "Pegá la letra primero, una línea por subtítulo."; return; }
  generatedSubs = items;
  $("subsPreview").hidden = false;
  $("subsPreview").textContent = buildSrt(items);
  $("dlSrt").hidden = false;
  $("dlAss").hidden = false;
});

$("dlSrt").addEventListener("click", () => {
  if (generatedSubs) download("subtitulos.srt", buildSrt(generatedSubs), "text/plain");
});
$("dlAss").addEventListener("click", () => {
  if (generatedSubs) download("subtitulos-estilos.ass", buildAss(generatedSubs, $("title").value.trim()), "text/plain");
});

// --- Generador de portada 1280×720 ---
let thumbImg = null;

$("thumbImage").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => { thumbImg = img; drawThumb(); };
  img.src = URL.createObjectURL(file);
});

function wrapTitle(ctx, title, maxWidth) {
  const words = title.toUpperCase().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function drawThumb() {
  const canvas = $("thumbCanvas");
  const ctx = canvas.getContext("2d");
  const W = 1280, H = 720;
  const accent = $("thumbAccent").value || "#ffc95c";
  const side = $("thumbSide").value;
  const title = ($("title").value.trim() || "Tu tema").toUpperCase();
  const hook = $("thumbHook").value.trim().toUpperCase();

  if (thumbImg) {
    const scale = Math.max(W / thumbImg.width, H / thumbImg.height);
    const w = thumbImg.width * scale, h = thumbImg.height * scale;
    ctx.drawImage(thumbImg, (W - w) / 2, (H - h) / 2, w, h);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#0a1a33"); g.addColorStop(0.55, "#123a63"); g.addColorStop(1, "#3a2408");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.78, H * 0.2, 40, W * 0.78, H * 0.2, 520);
    glow.addColorStop(0, "rgba(255,201,92,.55)"); glow.addColorStop(1, "rgba(255,201,92,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }

  // Degradado oscuro del lado del título
  const shade = ctx.createLinearGradient(side === "right" ? W * 0.35 : W * 0.65, 0, side === "right" ? W : 0, 0);
  shade.addColorStop(0, "rgba(2,8,18,0)"); shade.addColorStop(1, "rgba(2,8,18,.78)");
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
  const bottom = ctx.createLinearGradient(0, H * 0.5, 0, H);
  bottom.addColorStop(0, "rgba(2,8,18,0)"); bottom.addColorStop(1, "rgba(2,8,18,.55)");
  ctx.fillStyle = bottom; ctx.fillRect(0, 0, W, H);

  const margin = 56;
  const maxWidth = 640;
  let fontSize = 104;
  ctx.font = `bold ${fontSize}px Georgia, serif`;
  let lines = wrapTitle(ctx, title, maxWidth);
  while (lines.some((l) => ctx.measureText(l).width > maxWidth) && fontSize > 48) {
    fontSize -= 6;
    ctx.font = `bold ${fontSize}px Georgia, serif`;
    lines = wrapTitle(ctx, title, maxWidth);
  }
  const lineH = fontSize * 1.08;
  const blockH = lines.length * lineH + (hook ? 84 : 30);
  let y = H - margin - blockH + fontSize * 0.85;
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0,0,0,.85)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;

  lines.forEach((line, li) => {
    const isLast = li === lines.length - 1;
    const words = line.split(" ");
    const lastWord = words.pop();
    const rest = words.join(" ");
    const restW = rest ? ctx.measureText(rest + " ").width : 0;
    const lastW = ctx.measureText(lastWord).width;
    let x = side === "right" ? W - margin - restW - lastW : margin;
    ctx.fillStyle = "#f2f7ff";
    if (rest) { ctx.fillText(rest + " ", x, y); x += restW; }
    ctx.fillStyle = isLast ? accent : "#f2f7ff";
    ctx.fillText(lastWord, x, y);
    y += lineH;
  });

  // Línea acento + gancho industrial
  const ruleW = 430;
  const ruleX = side === "right" ? W - margin - ruleW : margin;
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = accent;
  ctx.fillRect(ruleX, y - fontSize * 0.55, ruleW, 6);
  if (hook) {
    ctx.font = "700 40px Arial, sans-serif";
    try { ctx.letterSpacing = "8px"; } catch (_) {}
    ctx.fillStyle = "#ffe9b8";
    const hookW = ctx.measureText(hook).width;
    ctx.fillText(hook, side === "right" ? W - margin - hookW : margin, y + 22);
    try { ctx.letterSpacing = "0px"; } catch (_) {}
  }
}

$("drawThumb").addEventListener("click", drawThumb);
$("dlThumb").addEventListener("click", () => {
  drawThumb();
  const a = document.createElement("a");
  a.href = $("thumbCanvas").toDataURL("image/jpeg", 0.92);
  a.download = "portada-youtube-1280x720.jpg";
  a.click();
});
drawThumb();

// --- Teaser vertical 9:16 ---
let teaserReady = false;

$("teaserVideo").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const video = $("teaserSrc");
  video.src = URL.createObjectURL(file);
  video.onloadedmetadata = () => {
    teaserReady = true;
    // Si el audio ya detectó actos, arrancar en el acto del duelo/conflicto.
    if (audioBoundaries) $("teaserStart").value = Math.round(audioBoundaries[3]);
    $("teaserInfo").textContent = `Video cargado: ${fmt(video.duration)}. Ajustá el inicio y mirá la vista previa.`;
    seekTeaserPreview();
  };
});

function drawTeaserFrame() {
  const video = $("teaserSrc");
  const canvas = $("teaserCanvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = "#08101f"; ctx.fillRect(0, 0, W, H);
  if (teaserReady && video.videoWidth) {
    const targetRatio = W / H;
    const srcRatio = video.videoWidth / video.videoHeight;
    let sw, sh, sx, sy;
    if (srcRatio > targetRatio) {
      sh = video.videoHeight; sw = sh * targetRatio;
      sx = (video.videoWidth - sw) * (Number($("teaserX").value) / 100); sy = 0;
    } else {
      sw = video.videoWidth; sh = sw / targetRatio;
      sx = 0; sy = (video.videoHeight - sh) / 2;
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, W, H);
  }
  const shade = ctx.createLinearGradient(0, H * 0.55, 0, H);
  shade.addColorStop(0, "rgba(2,8,18,0)"); shade.addColorStop(1, "rgba(2,8,18,.82)");
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);

  const accent = $("thumbAccent").value || "#ffc95c";
  const title = ($("title").value.trim() || "Tu tema").toUpperCase();
  const hook = $("thumbHook").value.trim().toUpperCase();
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,.9)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
  const k = W / 540;
  let size = 54 * k;
  ctx.font = `bold ${size}px Georgia, serif`;
  while (ctx.measureText(title).width > W - 56 * k && size > 26 * k) {
    size -= 4 * k; ctx.font = `bold ${size}px Georgia, serif`;
  }
  ctx.fillStyle = "#f2f7ff";
  ctx.fillText(title, W / 2, H - (hook ? 118 : 72) * k);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = accent;
  ctx.fillRect(W / 2 - 90 * k, H - (hook ? 100 : 54) * k, 180 * k, 5 * k);
  if (hook) {
    ctx.font = `700 ${27 * k}px Arial, sans-serif`;
    try { ctx.letterSpacing = "5px"; } catch (_) {}
    ctx.fillStyle = "#ffe9b8";
    ctx.fillText(hook, W / 2, H - 52 * k);
    try { ctx.letterSpacing = "0px"; } catch (_) {}
  }
  ctx.textAlign = "left";
}

function seekTeaserPreview() {
  const video = $("teaserSrc");
  if (!teaserReady) { drawTeaserFrame(); return; }
  video.currentTime = Math.min(Number($("teaserStart").value) || 0, Math.max(0, video.duration - 0.5));
  video.onseeked = () => drawTeaserFrame();
}

$("previewTeaser").addEventListener("click", seekTeaserPreview);
$("teaserX").addEventListener("input", drawTeaserFrame);
drawTeaserFrame();

$("exportTeaser").addEventListener("click", async () => {
  const video = $("teaserSrc");
  if (!teaserReady) { $("teaserInfo").textContent = "Subí primero tu videoclip."; return; }
  const start = Number($("teaserStart").value) || 0;
  const len = Math.min(Number($("teaserLen").value) || 30, Math.max(1, video.duration - start));
  const canvas = $("teaserCanvas");
  // Exportar a 1080×1920
  canvas.width = 1080; canvas.height = 1920;
  const stream = canvas.captureStream(30);
  try {
    const actx = new (window.AudioContext || window.webkitAudioContext)();
    const source = actx.createMediaElementSource(video);
    const dest = actx.createMediaStreamDestination();
    source.connect(dest); source.connect(actx.destination);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch (_) { /* sin audio si el navegador no lo permite */ }
  const mime = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
  if (!mime) { $("teaserInfo").textContent = "Tu navegador no soporta exportar video. Probá con Chrome."; canvas.width = 540; canvas.height = 960; drawTeaserFrame(); return; }
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    const ext = mime.includes("mp4") ? "mp4" : "webm";
    const blob = new Blob(chunks, { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `teaser-vertical-9x16.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
    canvas.width = 540; canvas.height = 960;
    drawTeaserFrame();
    $("teaserInfo").textContent = `Teaser exportado en 1080×1920 (${ext.toUpperCase()}), ${Math.round(len)} segundos. Listo para Reels, TikTok y Shorts.`;
  };
  video.pause();
  video.currentTime = start;
  await new Promise((r) => { video.onseeked = r; });
  recorder.start(250);
  await video.play();
  const t0 = performance.now();
  (function loop() {
    drawTeaserFrame();
    const elapsed = (performance.now() - t0) / 1000;
    $("teaserInfo").textContent = `Exportando… ${Math.min(100, Math.round(elapsed / len * 100))}%`;
    if (elapsed < len && !video.ended) requestAnimationFrame(loop);
    else { video.pause(); recorder.stop(); }
  })();
});

const savedProject = localStorage.getItem("aura-project");
if (savedProject) {
  const data = JSON.parse(savedProject);
  fillForm(data);
  $("savedNote").textContent = "Recuperé tu proyecto guardado.";
}
