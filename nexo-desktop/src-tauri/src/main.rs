#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

#[derive(Serialize, Clone)]
struct Game {
    name: String,
    platform: String,
    launch_id: String,
    appid: Option<u64>,
    install_path: Option<String>,
}

/// Extract every quoted value that follows `"key"` in Valve KeyValues text.
fn kv_values(text: &str, key: &str) -> Vec<String> {
    let mut out = Vec::new();
    let needle = format!("\"{}\"", key);
    let mut rest = text;
    while let Some(pos) = rest.find(&needle) {
        let after = &rest[pos + needle.len()..];
        if let Some(start) = after.find('"') {
            let tail = &after[start + 1..];
            if let Some(end) = tail.find('"') {
                out.push(tail[..end].replace("\\\\", "\\"));
                rest = &tail[end + 1..];
                continue;
            }
        }
        break;
    }
    out
}

fn drives() -> Vec<PathBuf> {
    ('C'..='Z')
        .map(|c| PathBuf::from(format!("{}:\\", c)))
        .filter(|p| p.exists())
        .collect()
}

fn steam_roots() -> Vec<PathBuf> {
    let mut roots = vec![
        PathBuf::from(r"C:\Program Files (x86)\Steam"),
        PathBuf::from(r"C:\Program Files\Steam"),
    ];
    // Steam or a library folder may live on any drive, at any top folder.
    for drive in drives() {
        let Ok(entries) = fs::read_dir(&drive) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_dir() { continue; }
            if path.join("steamapps").exists() && !roots.contains(&path) {
                roots.push(path.clone());
            }
            if let Ok(children) = fs::read_dir(&path) {
                for child in children.flatten() {
                    let cp = child.path();
                    if cp.is_dir() && cp.join("steamapps").exists() && !roots.contains(&cp) {
                        roots.push(cp);
                    }
                }
            }
        }
    }
    // Extra libraries declared in libraryfolders.vdf
    for root in roots.clone() {
        let vdf = root.join(r"steamapps\libraryfolders.vdf");
        if let Ok(text) = fs::read_to_string(&vdf) {
            for path in kv_values(&text, "path") {
                let p = PathBuf::from(path);
                if !roots.contains(&p) {
                    roots.push(p);
                }
            }
        }
    }
    roots
}

fn scan_steam() -> Vec<Game> {
    let mut games = Vec::new();
    for root in steam_roots() {
        let apps = root.join("steamapps");
        let Ok(entries) = fs::read_dir(&apps) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            let fname = entry.file_name().to_string_lossy().to_string();
            if !(fname.starts_with("appmanifest_") && fname.ends_with(".acf")) {
                continue;
            }
            let Ok(text) = fs::read_to_string(&path) else { continue };
            let appid = kv_values(&text, "appid").first().cloned().unwrap_or_default();
            let name = kv_values(&text, "name").first().cloned().unwrap_or_default();
            let installdir = kv_values(&text, "installdir").first().cloned();
            if appid.is_empty() || name.is_empty() {
                continue;
            }
            if name.starts_with("Steamworks") || name.starts_with("Steam Linux") {
                continue;
            }
            games.push(Game {
                name,
                platform: "Steam".into(),
                launch_id: appid.clone(),
                appid: appid.parse().ok(),
                install_path: installdir.map(|d| {
                    apps.join("common").join(d).to_string_lossy().to_string()
                }),
            });
        }
    }
    games
}

fn scan_epic() -> Vec<Game> {
    let mut games = Vec::new();
    let dir = Path::new(r"C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests");
    let Ok(entries) = fs::read_dir(dir) else { return games };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().map(|e| e != "item").unwrap_or(true) {
            continue;
        }
        let Ok(text) = fs::read_to_string(&path) else { continue };
        let Ok(json) = serde_json::from_str::<serde_json::Value>(&text) else { continue };
        let name = json["DisplayName"].as_str().unwrap_or_default().to_string();
        let app = json["AppName"].as_str().unwrap_or_default().to_string();
        if name.is_empty() || app.is_empty() {
            continue;
        }
        games.push(Game {
            name,
            platform: "Epic".into(),
            launch_id: app,
            appid: None,
            install_path: json["InstallLocation"].as_str().map(|s| s.to_string()),
        });
    }
    games
}

/// Executables that are never the game itself.
fn is_helper_exe(name: &str) -> bool {
    let n = name.to_lowercase();
    [
        "unins", "uninstall", "setup", "install", "crash", "report", "helper",
        "updater", "update", "launcher", "redist", "vcredist", "dxsetup",
        "easyanticheat", "battleye", "be_service", "eac", "cef", "steam",
        "epic", "origin", "eadesktop", "ubisoftconnect", "uplay", "galaxy",
        "riotclient", "battlenet", "agent", "notification", "overlay",
    ]
    .iter()
    .any(|k| n.contains(k))
}

/// Largest plausible game executable inside a folder (depth-limited).
fn find_main_exe(dir: &Path, depth: u32) -> Option<PathBuf> {
    let mut best: Option<(u64, PathBuf)> = None;
    let mut stack = vec![(dir.to_path_buf(), 0u32)];
    while let Some((d, level)) = stack.pop() {
        let Ok(entries) = fs::read_dir(&d) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                if level < depth {
                    stack.push((path, level + 1));
                }
            } else if path.extension().map(|e| e.eq_ignore_ascii_case("exe")).unwrap_or(false) {
                let fname = entry.file_name().to_string_lossy().to_string();
                if is_helper_exe(&fname) {
                    continue;
                }
                let size = entry.metadata().map(|m| m.len()).unwrap_or(0);
                if best.as_ref().map(|(s, _)| size > *s).unwrap_or(true) {
                    best = Some((size, path));
                }
            }
        }
    }
    best.map(|(_, p)| p)
}

fn exe_game(name: String, platform: &str, exe: PathBuf, install: Option<String>) -> Game {
    Game {
        name,
        platform: platform.into(),
        launch_id: exe.to_string_lossy().to_string(),
        appid: None,
        install_path: install.or_else(|| {
            exe.parent().map(|p| p.to_string_lossy().to_string())
        }),
    }
}

/// GOG / Ubisoft / EA / Battle.net / Riot via Windows uninstall registry.
#[cfg(windows)]
fn scan_registry() -> Vec<Game> {
    use winreg::enums::*;
    use winreg::RegKey;

    let mut games = Vec::new();
    let hives = [
        (HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall"),
        (HKEY_LOCAL_MACHINE, r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall"),
        (HKEY_CURRENT_USER, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall"),
    ];
    for (hive, sub) in hives {
        let root = RegKey::predef(hive);
        let Ok(uninstall) = root.open_subkey(sub) else { continue };
        for key_name in uninstall.enum_keys().flatten() {
            let Ok(key) = uninstall.open_subkey(&key_name) else { continue };
            let name: String = key.get_value("DisplayName").unwrap_or_default();
            let publisher: String = key.get_value("Publisher").unwrap_or_default();
            let location: String = key.get_value("InstallLocation").unwrap_or_default();
            if name.is_empty() || location.is_empty() {
                continue;
            }
            let p = publisher.to_lowercase();
            let k = key_name.to_lowercase();
            let platform = if p.contains("gog") || k.starts_with("goggame") {
                "GOG"
            } else if p.contains("ubisoft") {
                "Ubisoft"
            } else if p.contains("electronic arts") || p == "ea" {
                "EA"
            } else if p.contains("blizzard") {
                "Battle.net"
            } else if p.contains("riot games") {
                "Riot"
            } else {
                continue;
            };
            // Skip the launchers themselves.
            let nl = name.to_lowercase();
            if ["galaxy", "connect", "ea app", "battle.net", "riot client", "origin"]
                .iter()
                .any(|s| nl.contains(s))
            {
                continue;
            }
            let dir = PathBuf::from(location.trim_matches('"'));
            if !dir.exists() {
                continue;
            }
            let icon: String = key.get_value("DisplayIcon").unwrap_or_default();
            let icon_exe = icon
                .trim_matches('"')
                .split(',')
                .next()
                .map(PathBuf::from)
                .filter(|e| {
                    e.extension().map(|x| x.eq_ignore_ascii_case("exe")).unwrap_or(false)
                        && e.exists()
                        && !is_helper_exe(&e.file_name().unwrap_or_default().to_string_lossy())
                });
            if let Some(exe) = icon_exe.or_else(|| find_main_exe(&dir, 2)) {
                games.push(exe_game(name, platform, exe, Some(dir.to_string_lossy().to_string())));
            }
        }
    }
    games
}

#[cfg(not(windows))]
fn scan_registry() -> Vec<Game> {
    Vec::new()
}

/// Riot titles installed under "Riot Games" folders on any drive.
fn scan_riot_folders() -> Vec<Game> {
    let mut games = Vec::new();
    for drive in drives() {
        let root = drive.join("Riot Games");
        let Ok(entries) = fs::read_dir(&root) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_dir() {
                continue;
            }
            let name = entry.file_name().to_string_lossy().to_string();
            if name.to_lowercase().contains("riot client") {
                continue;
            }
            if let Some(exe) = find_main_exe(&path, 3) {
                games.push(exe_game(name, "Riot", exe, Some(path.to_string_lossy().to_string())));
            }
        }
    }
    games
}

/// Games sitting in plain folders on any drive: X:\Games, X:\Juegos, etc.
fn scan_local_folders() -> Vec<Game> {
    let mut games = Vec::new();
    let roots = [
        "Games", "Juegos", "Game", "Juegos PC", "GOG Games", "Epic Games",
        "XboxGames", "Program Files\\GOG Galaxy\\Games",
    ];
    for drive in drives() {
        for root_name in roots {
            let root = drive.join(root_name);
            let Ok(entries) = fs::read_dir(&root) else { continue };
            for entry in entries.flatten() {
                let path = entry.path();
                if !path.is_dir() {
                    continue;
                }
                let name = entry.file_name().to_string_lossy().to_string();
                let nl = name.to_lowercase();
                if ["steam", "epic", "gog galaxy", "ubisoft", "riot", "battle.net"]
                    .iter()
                    .any(|s| nl == *s)
                {
                    continue;
                }
                if let Some(exe) = find_main_exe(&path, 3) {
                    let platform = if root_name == "XboxGames" { "Xbox" } else { "Local" };
                    games.push(exe_game(name, platform, exe, Some(path.to_string_lossy().to_string())));
                }
            }
        }
    }
    games
}


/// Folders that are never a game library.
fn is_system_folder(name: &str) -> bool {
    let n = name.to_lowercase();
    [
        "windows", "users", "programdata", "recovery", "$recycle.bin",
        "system volume information", "perflogs", "documents and settings",
        "msocache", "intel", "amd", "nvidia", "dell", "hp", "lenovo",
        "common files", "windowsapps", "windows defender", "microsoft",
        "google", "adobe", "mozilla", "java", "dotnet", "powershell",
        "internet explorer", "windows media player", "windows nt",
        "steam", "epic games launcher", "gog galaxy", "ubisoft game launcher",
        "riot client", "battle.net", "ea desktop", "origin",
        "discord", "spotify", "obs studio", "vlc", "winrar", "7-zip",
        "notepad++", "visual studio code", "microsoft vs code", "chrome",
        "google chrome", "mozilla firefox", "firefox", "opera", "brave",
        "telegram desktop", "whatsapp", "zoom", "slack", "teams",
        "microsoft teams", "office", "microsoft office", "libreoffice",
        "photoshop", "adobe photoshop", "premiere", "after effects",
        "blender", "audacity", "gimp", "itunes", "qbittorrent", "utorrent",
        "anydesk", "teamviewer", "cpu-z", "gpu-z", "hwmonitor", "msi afterburner",
        "geforce experience", "nvidia app", "amd software", "realtek",
        "logitech", "razer", "corsair", "steelseries", "nodejs", "python",
        "git", "github desktop", "steamtools", "wallpaper engine",
    ]
    .iter()
    .any(|k| n == *k)
}

/// Markers typical of a game install (Unreal .pak, Unity _Data, etc.).
fn has_game_markers(dir: &Path) -> bool {
    let mut stack = vec![(dir.to_path_buf(), 0u32)];
    while let Some((d, level)) = stack.pop() {
        let Ok(entries) = fs::read_dir(&d) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            let fname = entry.file_name().to_string_lossy().to_lowercase();
            if path.is_dir() {
                if fname.ends_with("_data") || fname == "engine" || fname == "binaries" {
                    return true;
                }
                if level < 3 {
                    stack.push((path, level + 1));
                }
            } else if fname.ends_with(".pak")
                || fname == "unityplayer.dll"
                || fname.ends_with(".assets")
                || fname.ends_with(".uasset")
            {
                return true;
            }
        }
    }
    false
}

/// Folder stats used to tell a game apart from a regular program.
fn folder_stats(dir: &Path) -> (u64, u32, bool) {
    let mut total: u64 = 0;
    let mut dlls: u32 = 0;
    let mut content_dirs = false;
    let mut seen = 0u32;
    let mut stack = vec![(dir.to_path_buf(), 0u32)];
    while let Some((d, level)) = stack.pop() {
        let Ok(entries) = fs::read_dir(&d) else { continue };
        for entry in entries.flatten() {
            seen += 1;
            if seen > 6000 {
                return (total, dlls, content_dirs);
            }
            let path = entry.path();
            let fname = entry.file_name().to_string_lossy().to_lowercase();
            if path.is_dir() {
                if ["content", "assets", "data", "paks", "movies", "sound", "audio", "textures", "levels"]
                    .contains(&fname.as_str())
                {
                    content_dirs = true;
                }
                if level < 4 {
                    stack.push((path, level + 1));
                }
            } else {
                total += entry.metadata().map(|m| m.len()).unwrap_or(0);
                if fname.ends_with(".dll") {
                    dlls += 1;
                }
            }
        }
    }
    (total, dlls, content_dirs)
}

/// Decide whether a folder is a game and return its main executable.
/// Scoring keeps regular programs out: a folder needs real game signals
/// (engine markers, exe named like the folder, big install, game content),
/// not just any executable sitting inside.
fn game_candidate(dir: &Path, strict: bool) -> Option<PathBuf> {
    let exe = find_main_exe(dir, 3)?;
    let size = exe.metadata().map(|m| m.len()).unwrap_or(0);
    if size < 300_000 {
        return None;
    }
    let folder = normalize(&dir.file_name().unwrap_or_default().to_string_lossy());
    let stem = normalize(&exe.file_stem().unwrap_or_default().to_string_lossy());
    let name_match = !stem.is_empty() && stem.len() >= 3
        && (folder.contains(&stem) || stem.contains(&folder));
    if has_game_markers(dir) {
        return Some(exe);
    }
    let (total, dlls, content_dirs) = folder_stats(dir);
    let mut score = 0;
    if name_match { score += 2; }
    if total > 1_000_000_000 { score += 2; }
    else if total > 250_000_000 { score += 1; }
    if dlls >= 5 { score += 1; }
    if content_dirs { score += 1; }
    if size > 20_000_000 { score += 1; }
    let needed = if strict { 3 } else { 2 };
    if score >= needed { Some(exe) } else { None }
}

fn push_candidate(games: &mut Vec<Game>, dir: &Path, platform: &str, strict: bool) -> bool {
    let name = dir.file_name().unwrap_or_default().to_string_lossy().to_string();
    if name.is_empty() || is_system_folder(&name) {
        return false;
    }
    if let Some(exe) = game_candidate(dir, strict) {
        games.push(exe_game(name, platform, exe, Some(dir.to_string_lossy().to_string())));
        true
    } else {
        false
    }
}

/// Deep scan: every folder on every drive (C:, E:, ...), two levels down,
/// plus Program Files with stricter rules. This is what finds games that
/// live outside Steam/Epic folders, wherever the user put them.
fn scan_all_drives() -> Vec<Game> {
    let mut games = Vec::new();
    for drive in drives() {
        let Ok(entries) = fs::read_dir(&drive) else { continue };
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_dir() {
                continue;
            }
            let name = entry.file_name().to_string_lossy().to_string();
            let nl = name.to_lowercase();
            if nl == "program files" || nl == "program files (x86)" {
                if let Ok(children) = fs::read_dir(&path) {
                    for child in children.flatten() {
                        let cp = child.path();
                        if cp.is_dir() {
                            push_candidate(&mut games, &cp, "Local", true);
                        }
                    }
                }
                continue;
            }
            if is_system_folder(&name) {
                continue;
            }
            // The folder itself may be a game (E:\Elden Ring\...).
            if push_candidate(&mut games, &path, "Local", false) {
                continue;
            }
            // Or a container (E:\Mis juegos\Elden Ring\...).
            if let Ok(children) = fs::read_dir(&path) {
                for child in children.flatten() {
                    let cp = child.path();
                    if cp.is_dir() {
                        push_candidate(&mut games, &cp, "Local", false);
                    }
                }
            }
        }
    }
    games
}

/// Folders the user added by hand, saved in %APPDATA%\Nexo\carpetas.txt.
fn custom_folders_file() -> PathBuf {
    let base = std::env::var("APPDATA").unwrap_or_else(|_| ".".into());
    PathBuf::from(base).join("Nexo").join("carpetas.txt")
}

fn scan_custom_folders() -> Vec<Game> {
    let mut games = Vec::new();
    let Ok(text) = fs::read_to_string(custom_folders_file()) else { return games };
    for line in text.lines() {
        let root = PathBuf::from(line.trim());
        if !root.is_dir() {
            continue;
        }
        if push_candidate(&mut games, &root, "Local", false) {
            continue;
        }
        if let Ok(children) = fs::read_dir(&root) {
            for child in children.flatten() {
                let cp = child.path();
                if cp.is_dir() {
                    push_candidate(&mut games, &cp, "Local", false);
                }
            }
        }
    }
    games
}

/// Open the Windows folder picker, remember the folder and rescan.
#[tauri::command]
fn add_scan_folder() -> Result<Vec<Game>, String> {
    let script = "Add-Type -AssemblyName System.Windows.Forms; \
        $d = New-Object System.Windows.Forms.FolderBrowserDialog; \
        $d.Description = 'Elegi la carpeta donde tenes tus juegos'; \
        if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $d.SelectedPath }";
    let output = Command::new("powershell")
        .args(["-NoProfile", "-STA", "-Command", script])
        .output()
        .map_err(|e| e.to_string())?;
    let chosen = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if chosen.is_empty() {
        return Err("cancelado".into());
    }
    let file = custom_folders_file();
    if let Some(parent) = file.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let mut existing = fs::read_to_string(&file).unwrap_or_default();
    if !existing.lines().any(|l| l.trim().eq_ignore_ascii_case(&chosen)) {
        existing.push_str(&chosen);
        existing.push('\n');
        fs::write(&file, existing).map_err(|e| e.to_string())?;
    }
    Ok(scan_games())
}

fn normalize(name: &str) -> String {
    name.to_lowercase()
        .chars()
        .filter(|c| c.is_alphanumeric())
        .collect()
}

#[tauri::command]
fn scan_games() -> Vec<Game> {
    let mut all = scan_steam();
    all.extend(scan_epic());
    all.extend(scan_registry());
    all.extend(scan_riot_folders());
    all.extend(scan_local_folders());
    all.extend(scan_custom_folders());
    all.extend(scan_all_drives());

    // One entry per game: platform installs win over plain local folders,
    // and the same install folder is never listed twice.
    all.sort_by_key(|g| if g.platform == "Local" { 1 } else { 0 });
    let mut seen_names: HashSet<String> = HashSet::new();
    let mut seen_paths: HashSet<String> = HashSet::new();
    let mut games: Vec<Game> = Vec::new();
    for g in all {
        let key = normalize(&g.name);
        let path_key = g
            .install_path
            .as_deref()
            .unwrap_or_default()
            .to_lowercase()
            .trim_end_matches('\\')
            .to_string();
        if seen_names.contains(&key) {
            continue;
        }
        if !path_key.is_empty() && seen_paths.contains(&path_key) {
            continue;
        }
        seen_names.insert(key);
        if !path_key.is_empty() {
            seen_paths.insert(path_key);
        }
        games.push(g);
    }
    games.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    games
}

#[tauri::command]
fn launch_game(platform: String, launch_id: String) -> Result<(), String> {
    match platform.as_str() {
        "Steam" => {
            let url = format!("steam://rungameid/{}", launch_id);
            Command::new("cmd")
                .args(["/C", "start", "", &url])
                .spawn()
                .map_err(|e| e.to_string())?;
        }
        "Epic" => {
            let url = format!(
                "com.epicgames.launcher://apps/{}?action=launch&silent=true",
                launch_id
            );
            Command::new("cmd")
                .args(["/C", "start", "", &url])
                .spawn()
                .map_err(|e| e.to_string())?;
        }
        // GOG, Ubisoft, EA, Battle.net, Riot, Xbox, Local: launch_id is the .exe
        _ => {
            let exe = PathBuf::from(&launch_id);
            if !exe.exists() {
                return Err(format!("No se encontró el ejecutable: {}", launch_id));
            }
            let mut cmd = Command::new(&exe);
            if let Some(dir) = exe.parent() {
                cmd.current_dir(dir);
            }
            cmd.spawn().map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![scan_games, launch_game, add_scan_folder])
        .run(tauri::generate_context!())
        .expect("error al iniciar Nexo");
}
