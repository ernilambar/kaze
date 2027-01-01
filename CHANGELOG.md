# Changelog

## 0.1.12 - 2026-12-31

- Added: Open Tabs palette to switch between open tabs
- Changed: Tab strip scrolls instead of squeezing tab titles
- Fixed: Pinned tabs with similar names get distinct labels
- Fixed: Same-named tabs show only as much folder path as each needs
- Fixed: Resting mouse pointer no longer steals the palette selection

## 0.1.11 - 2026-12-30

- Added: Syntax highlighting and file icon for Blood files
- Added: Match highlighting in Find in Files results
- Added: Author and Home Page links in the About panel
- Changed: Unknown file types show a muted document icon
- Fixed: Find in Folder scope no longer carries over to another workspace

## 0.1.10 - 2026-12-22

- Changed: Settings sections use a flat selection style
- Fixed: PHP heredoc and nowdoc highlighting

## 0.1.9 - 2026-12-10

- Changed: Duplicate asks for the copy's name instead of appending copy
- Changed: Sidebar visibility moves from Settings to session state

## 0.1.8 - 2026-12-05

- Changed: Status bar hides file type and cursor when no tab is open
- Fixed: Status bar branch follows the active file
- Fixed: Sidebar and tab icons align with their labels

## 0.1.7 - 2026-11-28

- Added: Pinned tabs that stay left, survive relaunch
- Added: Find in Folder in the folder context menu
- Added: Rename, move, duplicate and delete in the tab context menu
- Added: Editor links open in the system browser
- Fixed: Word completions and link detection work in the editor
- Fixed: Rename cannot turn into a move when a path is typed
- Fixed: Expanded folders stay open when switching views or moving folders

## 0.1.6 - 2026-11-25

- Added: Expanded folders are restored with the tree

## 0.1.5 - 2026-11-25

- Added: Homebrew tap installation instructions
- Fixed: Gutter baselines refresh after commits made outside Kaze

## 0.1.4 - 2026-11-23

- Added: Syntax highlighting for Go module files
- Changed: Kaze now requires macOS 15 or later

## 0.1.3 - 2026-11-22

- Added: macOS document types so Finder can open files with Kaze
- Added: Switch Workspace command in the command palette
- Added: Resizable sidebar
- Added: Syntax highlighting for Svelte, TOML, dotenv, ignore, log, plist, patch, and diff files
- Added: Git change marks on folders, dimmed ignored entries, and nested repository discovery
- Changed: Diff tabs color additions and deletions
- Fixed: Quoted `$(...)` broke shell highlighting for the rest of the file
- Fixed: Spurious TypeScript diagnostics for files outside a project
- Fixed: Git gutter marks for ignored files
- Fixed: Deleted files left out of tree decorations

## 0.1.2 - 2026-11-18

- Added: Settings files open in Kaze tabs and reload when changed on disk
- Fixed: Sidebar roots can no longer be moved or trashed from the tree

## 0.1.1 - 2026-11-17

- Added: Per-window sidebar roots and `.gitignore`-aware Quick Open
- Added: Per-file indentation detection with a status-bar picker
- Added: Monaco view options and line commands

## 0.1.0 - 2026-11-17

- Initial release
