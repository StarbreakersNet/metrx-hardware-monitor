# metrx-hardware-monitor

[![Stable](https://img.shields.io/github/v/release/StarbreakersNet/metrx-hardware-monitor?label=stable)](https://github.com/StarbreakersNet/metrx-hardware-monitor/releases/latest)
[![Beta](https://img.shields.io/github/v/release/StarbreakersNet/metrx-hardware-monitor?include_prereleases&sort=semver&filter=!*-alpha*&label=beta)](https://github.com/StarbreakersNet/metrx-hardware-monitor/releases)
[![Release](https://github.com/StarbreakersNet/metrx-hardware-monitor/actions/workflows/release.yml/badge.svg?event=workflow_dispatch)](https://github.com/StarbreakersNet/metrx-hardware-monitor/actions/workflows/release.yml)
[![License](https://img.shields.io/github/license/StarbreakersNet/metrx-hardware-monitor)](LICENSE)

A [Tauri](https://tauri.app) application with Vue that allows users to monitor their hardware status in real-time. This application provides a user-friendly interface to display various hardware metrics, making it easier for users to keep an eye on their system's health and performance.

**Website**: <https://starbreakersnet.github.io/metrx-hardware-monitor/>

## Download

Download the installer for your system from the [latest release](https://github.com/StarbreakersNet/metrx-hardware-monitor/releases/latest):

| System                            | File                                                          |
| --------------------------------- | ------------------------------------------------------------- |
| Windows 10 / 11 (x64)             | `Metrx-Windows.exe`                                           |
| macOS 13 or later (Apple Silicon) | `Metrx-macOS.dmg`                                             |
| Linux (x64)                       | `Metrx-Linux.deb` (Debian, Ubuntu…) or `Metrx-Linux.AppImage` |

Older versions have their number in the file names, for example `Metrx_2.0.0_x64-setup.exe`.

Metrx then updates itself. To get pre-releases, choose the **Beta** or **Alpha** update
channel in Settings > Updates.

- Windows: the installer is not signed yet. If SmartScreen warns about it, click "More info" then
  "Run anyway".
- macOS: the application is signed but not notarized yet. If macOS blocks it on first launch, open
  System Settings > Privacy & Security and click "Open Anyway".

## Features

- Real-time hardware monitoring
- Customizable dashboard with various metrics
- Probes of your other machines running Metrx, over the local network
- Fully responsive design
- Start on login option and system tray support
- User settings persistence through `tauri-plugin-store` and `pinia-plugin-persistedstate`
- Cross-platform support (Windows, macOS, Linux)

## Architecture

```
src/            Vue 3 interface (Naive UI, Chart.js, Pinia)
  api/          Thin wrappers around the Tauri APIs used by the interface
src-tauri/      Rust backend: window, tray, settings, auto-updater, sidecar relay
src-sidecar/    Metrics collector: Bun + systeminformation, compiled to a standalone binary
site/           Website: Vue 3 and three.js, on its own (dependencies, checks, translations)
```

Hardware metrics are collected by [systeminformation](https://systeminformation.io) running in a
small [Bun](https://bun.sh) executable (the _sidecar_), started and stopped by Tauri. The interface
talks to it through the Rust backend, one JSON message per line:

```
Vue (webview) ──invoke──▶ Rust (Tauri) ──stdin──▶ sidecar (Bun + systeminformation)
              ◀──event───              ◀─stdout──
```

The Rust side only relays messages: to expose a new systeminformation function, add it to
`src-sidecar/index.js` and call it from `src/api/metrics.js`.

### Sharing between machines

Off by default. A machine that shares its probes (Settings > Network) is read by the other Metrx it
allowed, and by nothing else:

- The Rust backend (`src-tauri/src/remote/`) listens on TCP port 47610, or one of the next nine when
  it is taken, and only accepts addresses of the local network. mDNS (`_metrx._tcp`) lets the other
  machines find it
- Nothing listens while sharing is off, so Windows only asks to allow Metrx through its firewall when
  sharing is turned on. Reading another machine does not open any port on Windows
- A 6-digit code, shown on one machine and typed on the other, links them. It works once, for two
  minutes. From then on, each one recognizes the other by its key
- Everything goes through an encrypted channel ([Noise](https://noiseprotocol.org)), one way: a
  linked Metrx can only read what `src-sidecar/shared-metrics.js` lists
- Each probe has a checkbox in the Probes page. An unchecked or hidden probe is removed before
  sending. Everything else is sent once when a machine connects, then only what it displays

### Translations

The application is available in French and English. Texts live in `locales/*.json`:

- `app`: the interface, through [vue-i18n](https://vue-i18n.intlify.dev)
- `native`: texts displayed by Rust (tray menu, notifications, macOS menu bar, update messages)

Both files must contain the same keys: a Rust test (`cargo test`) checks it in CI.

Issue templates (`.github/ISSUE_TEMPLATE`) only exist in French and English: for any other language,
the "Report an issue" link opens the English template (`ISSUE_TEMPLATE_LANGUAGES` in
`src/models/repository.js`).

## Recommended IDE Setup

- [IntelliJ IDEA Ultimate](https://www.jetbrains.com/idea/) with [Vue.js](https://www.jetbrains.com/help/idea/vue-js.html), [ESLint](https://www.jetbrains.com/help/idea/eslint.html), [Prettier](https://www.jetbrains.com/help/idea/prettier.html) and [Rust](https://www.jetbrains.com/rust/)
- or [VS Code](https://code.visualstudio.com/) with the recommended extensions (`.vscode/extensions.json`)

## Project Setup

### Prerequisites

- [Node.js](https://nodejs.org) 22+ with Corepack enabled (`corepack enable`), the project uses Yarn 4
- [Rust](https://www.rust-lang.org/tools/install) with rustup, which installs the version set in `rust-toolchain.toml` by itself
- The [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS:
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
  - **Windows**: Visual Studio Build Tools with the "Desktop development with C++" workload (WebView2 is already installed on Windows 10/11)
  - **Linux** (Debian/Ubuntu 22.04+):
    ```bash
    sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
    ```

Bun does not need to be installed globally: it is installed as a dev dependency.

### Install

```bash
yarn install
```

### Development

To start the application in development mode with hot-reload, run:

```bash
yarn dev
```

The development build uses its own identifier (`com.starbreakers.metrx.dev`), so its settings are
kept apart from an installed version of Metrx.

### Build

To build the application for the current platform:

```bash
yarn build
```

Installers are generated in `src-tauri/target/release/bundle/`.

### Lint & format

```bash
yarn lint
```

```bash
yarn format
```

### Website

The website lives in `site/`, with its own dependencies:

```sh
cd site
yarn install
yarn dev
```

`yarn build` writes one ready-made page per language in `site/dist`. A merge into `main` that
changes `site/` or `locales/` puts it online on GitHub Pages (`site.yml` workflow). Its texts are in
`site/src/locales`, except the names on the data wall, which come from the application's `locales/`.

## Releases

Versions are published with the workflows shared by the StarbreakersNet apps,
[release-workflows](https://github.com/StarbreakersNet/release-workflows): its README describes the
whole process and what to do when something goes wrong.

`main` is the only long-lived branch: changes go through a branch (`feat/…`, `fix/…`) and a pull
request to `main`. Nobody writes a version number: it is computed from the tags, and `Cargo.toml` is
the only place that holds it.

User-facing changes are listed under `## [Unreleased]` in the pull request that makes them, in English
in `CHANGELOG.md` and in French in `CHANGELOG.fr.md`, with the same sections and the same lines. This
section describes the difference with the latest stable version: a pull request that changes something
only published in beta edits its line. Tooling, CI or dev dependency changes are not listed.

To publish a version, run the "release" workflow (Actions > release > Run workflow):

| Channel  | Run it on                                                      | Published                                               |
| -------- | -------------------------------------------------------------- | ------------------------------------------------------- |
| `beta`   | `main`                                                         | Once approved in the run                                |
| `alpha`  | The branch to try                                              | Once approved in the run                                |
| `stable` | `main`, or a `fix/…` branch started from the latest stable tag | When its version pull request, once approved, is merged |

The version bump (`patch`, `minor` or `major`) is counted from the latest stable version, and the
largest one since then wins. A dry run only shows the number, the notes and what was merged.

Versions are approved by the `release-approvers` team. A beta or an alpha waits for it after its build:
a member opens the run, then clicks "Review deployments" and "Approve and deploy". Until a version is
published, do not merge a pull request that changes `.github/workflows`: the release would fail.

| Workflow      | Role                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------- |
| `release.yml` | Prepares a version, publishes betas and alphas, opens the pull request of a stable            |
| `main.yml`    | Runs at every push on `main`: publishes the stable just merged, or runs the checks            |
| `checks.yml`  | Lint, tests and changelogs, on pull requests too                                              |
| `build.yml`   | Builds and signs the installers, and writes `latest.json`, which the application updates from |

To get unsigned test installers of a branch, run the "build" workflow (Actions > build > Run workflow).

### Auto-updates

Updates are signed with a dedicated key (it is not related to OS code signing). Generate it once:

```bash
yarn tauri signer generate -w ~/.tauri/metrx.key
```

- Put the content of `~/.tauri/metrx.key.pub` in `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`)
- Add the repository secrets `TAURI_SIGNING_PRIVATE_KEY` (content of `~/.tauri/metrx.key`) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
- Keep a backup of the private key: without it, installed versions can no longer be updated

### Code signing

| Platform | Repository secrets                                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| macOS    | `CSC_LINK` (base64 `.p12` Developer ID certificate), `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` |
| Windows  | Not signed yet                                                                                                                      |
| Linux    | Not signed (AppImage / .deb)                                                                                                        |

macOS notarization requires an active Apple Developer Program membership. To publish a signed but
not notarized macOS build, create the repository variable `MACOS_NOTARIZE` with the value `false`
(Settings > Secrets and variables > Actions > Variables).

## Configuration

User settings can be adjusted in the application's settings menu. Interface settings are persisted
with `pinia-plugin-persistedstate`, system settings (start on login, start minimized) with
`tauri-plugin-store`.

### Contributing

Contributions are welcome! Feel free to open an issue or a pull request. By contributing, you agree
that your contributions are licensed under the GPL-3.0-or-later license of the project.

### License

Copyright (C) 2022-2026 StarbreakersNet

This program is free software: you can redistribute it and/or modify it under the terms of the GNU
General Public License as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version. See the [LICENSE](LICENSE) file for details.
