# metrx-hardware-monitor

[![Live](https://img.shields.io/github/v/release/StarbreakersNet/metrx-hardware-monitor?label=live)](https://github.com/StarbreakersNet/metrx-hardware-monitor/releases/latest)
[![Preview](https://img.shields.io/github/v/release/StarbreakersNet/metrx-hardware-monitor?include_prereleases&sort=semver&filter=!*-alpha*&label=preview)](https://github.com/StarbreakersNet/metrx-hardware-monitor/releases)
[![Release](https://github.com/StarbreakersNet/metrx-hardware-monitor/actions/workflows/prepare-release.yml/badge.svg?event=workflow_dispatch)](https://github.com/StarbreakersNet/metrx-hardware-monitor/actions/workflows/prepare-release.yml)
[![License](https://img.shields.io/github/license/StarbreakersNet/metrx-hardware-monitor)](LICENSE)

A [Tauri](https://tauri.app) application with Vue that allows users to monitor their hardware status in real-time. This application provides a user-friendly interface to display various hardware metrics, making it easier for users to keep an eye on their system's health and performance.

## Download

Download the installer for your system from the [latest release](https://github.com/StarbreakersNet/metrx-hardware-monitor/releases/latest):

| System                            | File                                                                              |
| --------------------------------- | --------------------------------------------------------------------------------- |
| Windows 10 / 11 (x64)             | `Metrx_<version>_x64-setup.exe`                                                   |
| macOS 13 or later (Apple Silicon) | `Metrx_<version>_aarch64.dmg`                                                     |
| Linux (x64)                       | `Metrx_<version>_amd64.deb` (Debian, Ubuntu…) or `Metrx_<version>_amd64.AppImage` |

Metrx then updates itself. To get pre-releases, choose the **Preview** (beta) or **Nightly** (alpha)
update channel in Settings > Updates.

- Windows: the installer is not signed yet. If SmartScreen warns about it, click "More info" then
  "Run anyway".
- macOS: the application is signed but not notarized yet. If macOS blocks it on first launch, open
  System Settings > Privacy & Security and click "Open Anyway".

## Features

- Real-time hardware monitoring
- Customizable dashboard with various metrics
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
- [Rust](https://www.rust-lang.org/tools/install) (stable)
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

## Releases

Versions follow [Semantic Versioning](https://semver.org/): successive pre-releases of a version are
numbered `2.1.0-alpha.1`, `2.1.0-beta.1`, `2.1.0-beta.2`… before `2.1.0`.

`main` is the only long-lived branch: changes go through a branch (`feat/…`, `fix/…`) and a pull
request to `main`, and every version, pre-release or release, is a tag on `main`.

User-facing changes are listed under `## [Unreleased]` as they are merged, in English in `CHANGELOG.md`
and in French in `CHANGELOG.fr.md`: same sections, same order. Tooling, CI or dev dependency changes
are not listed and do not need a release. For now, the release workflows only read the English file.

To publish a version, from the browser:

1. Run the "Prepare release" workflow on `main` (Actions > Prepare release > Run workflow) and pick the channel
   (`alpha`, `beta` or `stable`). The number is computed from the last tag of the branch, unless one
   is typed in. After a stable version, the scope decides which version comes next:

   | Last version    | Channel  | Scope                 | Next version    |
   | --------------- | -------- | --------------------- | --------------- |
   | `2.1.0`         | `alpha`  | `nouveauté` (feature) | `2.2.0-alpha.1` |
   | `2.1.0`         | `beta`   | `correctif` (fix)     | `2.1.1-beta.1`  |
   | `2.1.0`         | `stable` | `majeure` (major)     | `3.0.0`         |
   | `2.2.0-alpha.1` | `alpha`  | ignored               | `2.2.0-alpha.2` |
   | `2.2.0-alpha.2` | `beta`   | ignored               | `2.2.0-beta.1`  |
   | `2.2.0-beta.1`  | `stable` | ignored               | `2.2.0`         |

   A version already in beta cannot go back to alpha: `2.2.0-alpha.3` is older than `2.2.0-beta.1`.

2. The workflow prepares `CHANGELOG.md`, runs the lint and tests, then builds and signs the installers.
   [release-it](https://github.com/release-it/release-it) renames the `[Unreleased]` section to the
   version and date, and stops if there is nothing to release. When the channel changes
   (`2.1.0-beta.4` to `2.1.0`), the notes of the previous pre-releases are gathered in the new
   section. If a build fails, use "Re-run failed jobs": nothing is tagged or published yet.
3. Once the three builds have succeeded, the workflow opens a `release/<version>` pull request with a
   link to the installers. The notes can still be edited in `CHANGELOG.md` on that branch. Closing the
   pull request cancels the release.
4. Merge the pull request to start the "Publish release" workflow: the last commit of its branch is tagged, and the release is published with
   the same installers.

Code merged into `main` after the workflow started is not part of the version: run the workflow again
to include it, which updates the pull request. Do the same if `CHANGELOG.md` conflicts. Only one
version can be in progress per branch: merge or close its pull request before preparing another
number.

If the installers have expired when the pull request is merged (90 days by default), or if code was
added to the release branch itself, "Publish release" tests and builds that branch again before publishing.

The "Simulation" option only shows the number and the notes. To let the workflow open the pull request
itself, enable "Allow GitHub Actions to create and approve pull requests" (Settings > Actions >
General, in the organization first, then in the repository). Otherwise, it gives a link to open it by
hand.

To fix a release while `main` already holds unreleased work, create a `hotfix/2.1.1` branch from its
tag, merge the fix and its `CHANGELOG.md` entry into it with a pull request, run "Prepare release" on that branch, then
merge it into `main` with a pull request. If `.github/release-version` conflicts, keep the version of
`main`.

These two workflows are the only way to publish: pushing a tag by hand does not build or release anything. "Publish release" also refuses a change of `.github/release-version` that does not come from a merged `release/<version>` pull request.

Versions containing `-beta` or `-alpha` are published as pre-releases and delivered to the matching
update channel.

Pull requests only run the lint and tests. To get unsigned test installers of a branch, run the
"Test installers" workflow (Actions > Test installers > Run workflow).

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
