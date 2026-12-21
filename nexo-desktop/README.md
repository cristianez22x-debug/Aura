# ⬡ Nexo — app de escritorio para Windows

Launcher unificado de Cristian: todos tus juegos, en uno. Detecta los juegos
instalados de **Steam** y **Epic Games** en Windows 10, los muestra con sus
portadas y los lanza con un clic. Incluye el recomendador **“¿Qué juego
hoy?”** según tu tiempo y tu ánimo.

## Cómo se compila el instalador

No hace falta instalar nada en tu PC: GitHub compila por vos.

1. Cada vez que se sube código a `nexo-desktop/`, GitHub Actions corre el
   workflow **Nexo Windows** en una máquina Windows.
2. Al terminar, en la pestaña **Actions** del repo queda el artefacto
   **Nexo-instalador-windows** con el instalador `.exe` (NSIS).
3. Descargalo, instalalo en tu Windows 10 y abrí Nexo: escanea Steam y Epic
   automáticamente.

> Nota: el workflow vive en `.github/workflows/` en la raíz del repo; la
> copia dentro de `nexo-desktop/.github/` es la referencia del proyecto.

## Desarrollo local (opcional)

Requiere Rust y Node:

```powershell
cargo install tauri-cli --version "^2" --locked
cargo tauri dev    # correr en modo desarrollo
cargo tauri build  # generar el instalador
```

## Estructura

- `src/` — interfaz (la misma del prototipo web, con puente a Tauri).
- `src-tauri/src/main.rs` — escaneo de Steam (`libraryfolders.vdf` +
  `appmanifest_*.acf`) y Epic (manifiestos `.item`), y lanzamiento por
  protocolo (`steam://`, `com.epicgames.launcher://`).

## Próximos pasos

- GOG, Battle.net, Riot, Ubisoft, EA, Xbox e itch.io.
- Horas jugadas, favoritos persistentes y estados guardados.
- Portadas para juegos que no están en Steam.
