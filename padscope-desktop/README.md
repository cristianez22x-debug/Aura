# 🎮 PadScope — app de escritorio para Windows

El detector de joystick de Cristian, como programa instalable. Detecta los
mandos conectados (USB o Bluetooth) y prueba botones, cruceta, sticks,
gatillos, vibración y drift, con resumen de posibles fallas e informe para
copiar o descargar. Funciona en la PC, sin internet.

La versión web sigue viva en https://cristianez22x-debug.github.io/Aura/joystick/

## Cómo se compila el instalador

No hace falta instalar nada en tu PC: GitHub compila por vos.

1. Cada vez que se sube código a `padscope-desktop/`, GitHub Actions corre el
   workflow **PadScope Windows** en una máquina Windows.
2. Al terminar, en la pestaña **Actions** del repo queda el artefacto
   **PadScope-instalador-windows** con el instalador `.exe` (NSIS).
3. Descargalo, instalalo en tu Windows 10 y abrí PadScope: conectá el
   joystick y apretá cualquier botón para que lo detecte.

> Nota: el workflow vive en `.github/workflows/padscope-windows.yml` en la
> raíz del repo. Como el instalador no está firmado, Windows puede mostrar el
> aviso de SmartScreen: tocá **Más información → Ejecutar de todas formas**.

## Desarrollo local (opcional)

Requiere Rust:

```powershell
cargo install tauri-cli --version "^2" --locked
cargo tauri dev    # correr en modo desarrollo
cargo tauri build  # generar el instalador
```

## Estructura

- `src/index.html` — interfaz completa (la misma de la versión web,
  rebrandizada como PadScope). Lee el mando con la Gamepad API del WebView2
  de Windows, que también expone la vibración.
- `src-tauri/` — envoltorio Tauri 2 que genera el instalador `.exe`.
