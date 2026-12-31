# Kaze

[![Latest release](https://img.shields.io/github/v/release/ernilambar/kaze?label=release)](https://github.com/ernilambar/kaze/releases/latest)
[![CI](https://github.com/ernilambar/kaze/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ernilambar/kaze/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/platform-macOS%2015%2B%20%C2%B7%20Apple%20silicon-lightgrey?logo=apple&logoColor=white)](docs/install.md)
[![License](https://img.shields.io/github/license/ernilambar/kaze)](LICENSE)

A lightweight macOS editor for code and plain text.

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
