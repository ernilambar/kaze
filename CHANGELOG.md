# Changelog

## X.X.X - YYYY-MM-DD
- Changed: Duplicate asks for the copy's name instead of appending copy
- Changed: sidebar visibility moves from Settings to session state

## 0.1.8 - 2026-12-05
- Changed: status bar hides file type and cursor when no tab is open
- Fixed: status bar branch follows the active file
- Fixed: sidebar and tab icons align with their labels

## 0.1.7 - 2026-11-28
- Added: pinned tabs that stay left, survive relaunch
- Added: Find in Folder in the folder context menu
- Added: rename, move, duplicate and delete in the tab context menu
- Added: editor links open in the system browser
- Fixed: word completions and link detection work in the editor
- Fixed: rename cannot turn into a move when a path is typed
- Fixed: expanded folders stay open when switching views or moving folders

## 0.1.6 - 2026-11-25
- Added: expanded folders are restored with the tree

## 0.1.5 - 2026-11-25
- Added: Homebrew tap installation instructions
- Fixed: gutter baselines refresh after commits made outside Kaze

## 0.1.4 - 2026-11-23
- Added: syntax highlighting for Go module files
- Changed: Kaze now requires macOS 15 or later

## 0.1.3 - 2026-11-22
- Added: macOS document types so Finder can open files with Kaze
- Added: Switch Workspace command in the command palette
- Added: resizable sidebar
- Added: syntax highlighting for Svelte, TOML, dotenv, ignore, log, plist, patch, and diff files
- Added: git change marks on folders, dimmed ignored entries, and nested repository discovery
- Changed: diff tabs color additions and deletions
- Fixed: quoted `$(...)` broke shell highlighting for the rest of the file
- Fixed: spurious TypeScript diagnostics for files outside a project
- Fixed: git gutter marks for ignored files
- Fixed: deleted files left out of tree decorations

## 0.1.2 - 2026-11-18
- Added: settings files open in Kaze tabs and reload when changed on disk
- Fixed: sidebar roots can no longer be moved or trashed from the tree

## 0.1.1 - 2026-11-17
- Added: per-window sidebar roots and `.gitignore`-aware Quick Open
- Added: per-file indentation detection with a status-bar picker
- Added: Monaco view options and line commands

## 0.1.0 - 2026-11-17
- Initial release
