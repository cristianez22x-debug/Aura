# Aura Studio

**De tu tema a tu videoclip.**

Aura Studio es un asistente de lanzamiento para músicos independientes: cargás tu canción y te arma el plan completo para publicar tu videoclip.

## Qué hace hoy (MVP)

- **Subida de audio** (MP3/WAV/M4A) analizada 100% en el navegador: detecta la duración, dibuja la forma de onda con reproductor y propone los cortes de cada acto según los cambios de energía del tema. El storyboard usa esos tiempos reales.
- Formulario del tema: título, artista, género/clima, duración, metáfora visual, estilo y letra por secciones.
- **Storyboard automático** en 5 actos con tiempos proporcionales a la duración del tema.
- **Prompt listo para copiar** por escena, con el estilo y la metáfora bloqueados para mantener consistencia.
- **Pack de YouTube**: título, descripción con capítulos y tags, listo para pegar.
- **Generador de subtítulos**: pegás la letra línea por línea, marcás la voz con `[Ella]`, `[Él]` o `[Final]` y opcionalmente el tiempo `[01:04]`; las líneas sin tiempo se reparten solas. Descarga `.srt` para YouTube y `.ass` con doble tipografía (ella serif gótica, él industrial en mayúsculas, final dorado).
- **Generador de portada 1280×720**: imagen de fondo propia o degradado, título en serif gótica con la última palabra en color acento, texto gancho industrial, posición izquierda/derecha y descarga JPG lista para YouTube.
- **Teaser vertical 9:16**: subís el videoclip, elegís inicio, duración y encuadre horizontal; Aura reencuadra a 1080×1920 con título y gancho quemados y lo exporta con audio, listo para Reels/TikTok/Shorts. Si ya analizaste el audio, propone arrancar en el acto del conflicto.
- **Checklist de lanzamiento** con progreso guardado en el navegador.
- **Exportación del proyecto** a Markdown.
- Demo incluida con el tema “Beneath the Ice”.

## Cómo probarlo

Abrí `index.html` en el navegador. No necesita servidor ni dependencias.

## Roadmap

- [x] Subida del audio y detección automática de secciones.
- [ ] Generación de keyframes y escenas desde los prompts.
- [x] Subtítulos con doble tipografía por voz + archivos `.srt` y `.ass`.
- [x] Portada de YouTube 1280×720 con imagen propia, acento y gancho.
- [x] Teaser vertical 9:16 exportable con audio.
- [ ] Cuentas y proyectos guardados en la nube.

## Origen

Nació de un proceso real: producir el videoclip de “Beneath the Ice” de punta a punta —concepto, escenas, subtítulos, portada y pack de subida— y convertir ese flujo en una herramienta para cualquier músico que lanza solo.
