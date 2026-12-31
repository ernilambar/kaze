# Kaze

A lightweight macOS editor for code and plain text.

[![Latest release](https://img.shields.io/github/v/release/ernilambar/kaze?label=release&color=blue)](https://github.com/ernilambar/kaze/releases/latest)
[![CI status](https://img.shields.io/github/actions/workflow/status/ernilambar/kaze/ci.yml?branch=main&label=CI)](https://github.com/ernilambar/kaze/actions/workflows/ci.yml)
[![Supported platforms](https://img.shields.io/badge/platform-macOS%2015%2B-blue?logo=apple)](docs/install.md)
[![License](https://img.shields.io/github/license/ernilambar/kaze?label=license&color=blue)](LICENSE)

![Kaze editor with the folder sidebar and tabs open](docs/screenshot.png)

## Features

- **Tabs and multiple windows** — each window has its own tabs and sidebar.
- **Multi-root folder sidebar** — with file operations, drag to move and Trash.
- **Workspaces** — committable `.kaze-workspace` files.
- **Quick Open** (<kbd>Cmd</kbd>+<kbd>P</kbd>) and **command palette**
  (<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>).
- **Find in Files** — regex, globs, `.gitignore`-aware, Replace All.
- **Monaco editor** — syntax highlighting, multi-cursor, case transforms.
- **Markdown and SVG preview**, plus an image viewer.
- **Live reload** — external changes reload clean tabs and refresh the tree.
- **Git status** — file and folder marks in the tree, plus gutter diff (read-only).

## Install

```sh
brew install --cask ernilambar/tap/kaze
```

Apple silicon and macOS 15 or later only. Manual download, first-launch notes
and uninstalling: [docs/install.md](docs/install.md).

## Command line

Install the tool from **Kaze → Install CLI…**, then:

```sh
kaze notes.txt  # open a file
kaze .          # add a folder to the sidebar
kaze --help     # usage without opening a window
```

Details: [docs/cli.md](docs/cli.md).

## Docs

- [Install](docs/install.md) — Homebrew, manual download, uninstall
- [Keyboard shortcuts](docs/keymaps.md) — defaults and `keybindings.json`
- [Settings](docs/settings.md) — `~/Library/Application Support/Kaze/settings.json`
- [Development](docs/development.md) — build, hot reload, release

## License

[MIT](LICENSE) © [Nilambar Sharma](https://www.nilambar.net)
