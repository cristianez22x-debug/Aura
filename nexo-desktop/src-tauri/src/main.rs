#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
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

fn steam_roots() -> Vec<PathBuf> {
    let mut roots = vec![
        PathBuf::from(r"C:\Program Files (x86)\Steam"),
        PathBuf::from(r"C:\Program Files\Steam"),
    ];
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
            // Skip Steamworks redistributables and tools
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

#[tauri::command]
fn scan_games() -> Vec<Game> {
    let mut games = scan_steam();
    games.extend(scan_epic());
    games.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    games.dedup_by(|a, b| a.name == b.name && a.platform == b.platform);
    games
}

#[tauri::command]
fn launch_game(platform: String, launch_id: String) -> Result<(), String> {
    let url = match platform.as_str() {
        "Steam" => format!("steam://rungameid/{}", launch_id),
        "Epic" => format!(
            "com.epicgames.launcher://apps/{}?action=launch&silent=true",
            launch_id
        ),
        _ => return Err(format!("Plataforma no soportada todavía: {}", platform)),
    };
    Command::new("cmd")
        .args(["/C", "start", "", &url])
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![scan_games, launch_game])
        .run(tauri::generate_context!())
        .expect("error al iniciar Nexo");
}
