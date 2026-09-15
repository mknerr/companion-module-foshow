# Project: companion-module-foshow

A Bitfocus Companion module. Built from `companion-module-base`; the reference
copies of the base library and the JS template are at
`~/claude-code/companion-module-base` and `~/claude-code/companion-module-template-js`.

## Scope

Module source in `src/`, the Companion manifest under `companion/`, actions,
feedbacks, presets, and the connection/config layer. Yarn-managed.

## The app side

FoShow itself is a macOS app built in Xcode at
`~/Documents/xcode/VideoPlayout` (project/target still named `VideoPlayout`).
Its `VideoPlayout/Network/RemoteControlManager.swift` defines the HTTP `/api/v1`
and OSC surfaces this module drives — that file is the source of truth when
`src/api.js` and the app disagree.

## Boundary

App icon and asset generation for the related Xcode app is not module work —
keep it out of this repo's history. Commits stay scoped to one repo at a time
even when a change spans both.

## Reference notes

Basic Memory has a `foShow` note under `projects/`, currently a placeholder.
Worth populating as real details settle.
