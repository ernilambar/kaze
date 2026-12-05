# Install

Kaze runs on Apple silicon and macOS 15 or later.

## Homebrew (recommended)

```sh
brew install --cask ernilambar/tap/kaze
```

The cask installs `Kaze.app` into `/Applications` and clears the quarantine
flag, so the first launch works immediately.

Upgrade with:

```sh
brew upgrade --cask kaze
```

## Manual download

Download `Kaze-macos-arm64.zip` from the
[latest release](https://github.com/ernilambar/kaze/releases/latest), unzip it
and move `Kaze.app` to `/Applications`.

The app is not notarized, so macOS blocks the first launch. Clear the
quarantine flag once:

```sh
xattr -dr com.apple.quarantine /Applications/Kaze.app
```

Or open it, then choose **Open Anyway** in **System Settings → Privacy &
Security**.

## Uninstall

```sh
brew uninstall --cask kaze
```

Or drag `Kaze.app` to the Trash. Settings and session state live in
`~/Library/Application Support/Kaze`; remove that folder too for a clean
uninstall.

## Build from source

Requirements, build commands and the release process are in
[development.md](development.md).
