# companion-module-foshow

A [Bitfocus Companion](https://bitfocus.io/companion) module for **FoShow**, a macOS broadcast playout
application. The module drives FoShow through its HTTP/JSON control surface and mirrors FoShow's live
state back into Companion variables and button feedbacks.

> Requires **Companion 5.1 or later**. Built against `@companion-module/base` 2.2 (`node22` runtime); the presets are drawn with Companion 5's layered buttons. On Companion 5.0, use [version 2.0.0](https://github.com/mknerr/companion-module-foshow/releases/tag/v2.0.0); on Companion 4.3, use [version 1.2.1](https://github.com/mknerr/companion-module-foshow/releases/tag/v1.2.1). Earlier Companion releases can't load any of them.

## Features

- **Transport:** Take, Play, Pause, Play/Pause toggle, Stop, Next, Previous, Jump to In/Out-point, Seek. Take plays the cued clip off air and, while a clip is on air, takes the next clip with its own transition.
- **Cueing:** Cue any clip from a dropdown that stays in sync with the current playlist.
- **Playlists:** Switch between playlists from a dropdown of everything FoShow knows about, by name, or step Next/Previous; toggle loop.
- **Reorder-proof cueing:** Cue Clip by Name matches on file name and Cue Clip by ID on the item's ID, so buttons survive playlist edits.
- **Countdowns:** clip and playlist clocks with progress gauges that turn amber, then red and flashing, as time runs out; thresholds are local variables on each button.
- **Lockout:** engage FoShow's lockout mode from a button; feedback lights amber while it is on.
- **Audio:** Set volume (0–100 %), step it up or down, set or toggle mute. A volume dial preset for rotary encoders (Stream Deck +) that keeps up with a fast turn.
- **DSK:** Fade to Black / Restore from Black with configurable durations.
- **Live feedbacks:** playing, on air, blacked-out, transitioning, ready-to-play, muted, on-air clip, loaded playlist.
- **Variables:** clip name, playlist name, timers (`m:ss` / `h:mm:ss`), volume, mute state, lockout, next clip, and more.
- **Preset pack** in FoShow's control-room look, so a fresh install has useful buttons immediately: a red Take key, countdowns, a cue grid that marks the clip on air and the next one, hold-to-confirm Stop and Unlock, and a combined Fade to Black / Restore.
- **Bonjour auto-discovery** of `_foshow._tcp` instances on the LAN (optional).

## Setup

### Install the module

The module isn't in Companion's module store, so it's installed from a package:

1. Download `foshow-<version>.tgz` from the [latest release](https://github.com/mknerr/companion-module-foshow/releases/latest) (on Companion 5.0, from [2.0.0](https://github.com/mknerr/companion-module-foshow/releases/tag/v2.0.0); on Companion 4.3, from [1.2.1](https://github.com/mknerr/companion-module-foshow/releases/tag/v1.2.1)).
2. In Companion, open **Modules**, click **Import module package** and choose the file.

### Connect to FoShow

1. In FoShow, open **Settings → Remote Control**, enable the HTTP API and note the **port** (default `7878`) and **API token**.
2. In Companion, add a new connection and search for **FoShow**.
3. Enter the **Host/IP** of the Mac running FoShow (a name such as `studio-mac.local` works too) and paste the **API token**.
   - Or pick the instance from **Auto-discover (Bonjour)** if it's on the same LAN.
4. The connection goes green once Companion reads `/status`. The Companion log will show the FoShow app version on first connect.

See [companion/HELP.md](./companion/HELP.md) for the full reference.

## Actions

| Action                  | Options                    | Description                                   |
| ----------------------- | -------------------------- | --------------------------------------------- |
| Take                    | —                          | Play the cued clip; on air, take the next one |
| Play                    | —                          | Start playback                                |
| Pause                   | —                          | Pause playback                                |
| Play/Pause Toggle       | —                          | Toggle between play and pause                 |
| Stop                    | —                          | Stop and reset to beginning                   |
| Next item               | —                          | Cut to the next clip (chosen, else following) |
| Previous item           | —                          | Jump to the previous item                     |
| Jump to In-point        | —                          | Seek to the current item's in-point           |
| Jump to Out-point       | —                          | Seek to the current item's out-point          |
| Cue Clip                | Clip (dropdown)            | Load a clip by position; on air, set as next  |
| Seek                    | Position (seconds)         | Seek to an absolute time                      |
| Set Volume              | Volume 0–100 %             | Set master output volume                      |
| Adjust Volume           | Step (−100 to 100)         | Raise or lower the volume by a step           |
| Set Mute                | Muted on/off               | Set mute state explicitly                     |
| Toggle Mute             | —                          | Toggle mute on/off                            |
| Fade to Black           | Duration (s)               | Fade output to black (default 1.0 s)          |
| Restore from Black      | Duration (s)               | Clear the black overlay (default 0.5 s)       |
| Switch Playlist         | Playlist (dropdown)        | Load a different playlist                     |
| Switch Playlist by Name | Name (text, variables ok)  | Load a playlist by name (unique prefix ok)    |
| Next Playlist           | —                          | Step to the next playlist (no wrap)           |
| Previous Playlist       | —                          | Step to the previous playlist (no wrap)       |
| Playlist Loop           | Toggle / On / Off          | Set the current playlist's loop flag          |
| Cue Clip by Name        | Clip (dropdown, custom ok) | Cue by file name; survives reordering         |
| Cue Clip by ID          | Clip (dropdown, custom ok) | Cue by item ID; survives reordering, renaming |
| Lockout                 | Toggle / On / Off          | FoShow refuses all playback commands while on |

## Feedbacks

| Feedback                 | Description                                                         |
| ------------------------ | ------------------------------------------------------------------- |
| Playback is running      | True while FoShow is playing                                        |
| A clip is on air         | True while program shows a clip, playing or paused                  |
| Output is faded to black | True while the DSK overlay is active                                |
| Transition in progress   | True during a crossfade                                             |
| Ready to play            | True when a clip is cued and ready                                  |
| Audio is muted           | True while master audio is muted                                    |
| Clip is on-air           | True when the item at a given index is current                      |
| Playlist is loaded       | True when the selected playlist is active                           |
| Lockout is on            | True while FoShow is in lockout mode                                |
| Playlist loop is on      | True when the current playlist loops                                |
| Time remaining is below  | True with fewer than N seconds left (optionally only while playing) |

## Variables

| Variable                                    | Type    | Description                                                          |
| ------------------------------------------- | ------- | -------------------------------------------------------------------- |
| `$(FoShow:is_playing)`                      | 0/1     | Playback running                                                     |
| `$(FoShow:is_on_air)`                       | 0/1     | A clip is on program, playing or paused                              |
| `$(FoShow:is_blacked_out)`                  | 0/1     | DSK overlay active                                                   |
| `$(FoShow:is_transitioning)`                | 0/1     | Transition in progress                                               |
| `$(FoShow:is_ready_to_play)`                | 0/1     | Clip cued and ready                                                  |
| `$(FoShow:is_muted)`                        | 0/1     | Master audio muted                                                   |
| `$(FoShow:master_volume)`                   | 0–100   | Master volume as a percentage                                        |
| `$(FoShow:current_item_index)`              | integer | 0-based index of the current item                                    |
| `$(FoShow:current_clip_name)`               | string  | Filename of the current clip                                         |
| `$(FoShow:current_playlist_name)`           | string  | Name of the loaded playlist                                          |
| `$(FoShow:current_time)`                    | m:ss    | Playhead position (h:mm:ss past an hour)                             |
| `$(FoShow:duration)`                        | m:ss    | Current item duration                                                |
| `$(FoShow:time_remaining)`                  | m:ss    | Time remaining in the current item                                   |
| `$(FoShow:time_remaining_seconds)`          | float   | Time remaining in seconds (raw)                                      |
| `$(FoShow:active_channel)`                  | a/b     | Active A/B player channel                                            |
| `$(FoShow:next_clip_name)`                  | string  | Clip FoShow will advance to (empty at end of a non-looping playlist) |
| `$(FoShow:next_item_index)`                 | integer | 0-based index of the next item, -1 if none                           |
| `$(FoShow:current_end_action)`              | string  | `advance`, `loopItem`, `holdLastFrame` or `fadeToBlack`              |
| `$(FoShow:is_locked)`                       | 0/1     | Lockout engaged                                                      |
| `$(FoShow:playlist_loops)`                  | 0/1     | Current playlist loops                                               |
| `$(FoShow:current_time_seconds)`            | float   | Time elapsed in the clip, in seconds                                 |
| `$(FoShow:clip_length_seconds)`             | float   | Clip length between its in and out points, in seconds                |
| `$(FoShow:clip_progress)`                   | 0–100   | How far through the clip                                             |
| `$(FoShow:item_number)`                     | integer | 1-based number of the current item (0 if the playlist is empty)      |
| `$(FoShow:item_count)`                      | integer | Items in the current playlist                                        |
| `$(FoShow:playlist_items)`                  | array   | Clip filenames in running order, for expressions                     |
| `$(FoShow:playlist_time_remaining)`         | m:ss    | Time left to the end of the playlist                                 |
| `$(FoShow:playlist_time_remaining_seconds)` | float   | The same, in seconds                                                 |
| `$(FoShow:playlist_progress)`               | 0–100   | How far through the playlist                                         |

## Connection states

| State              | Meaning                                                                  |
| ------------------ | ------------------------------------------------------------------------ |
| OK (green)         | `/status` is being polled successfully                                   |
| Connecting         | First poll in progress after (re)configuration                           |
| Bad config         | Missing host/token, or the token was rejected (HTTP 401)                 |
| Connection failure | Host unreachable / timed out; retries with exponential backoff up to 5 s |

## Development

```sh
corepack enable          # this module uses yarn 4 via corepack
yarn install
yarn lint                # prettier --check + eslint
yarn format              # prettier --write
yarn package             # build the installable .tgz with companion-module-build
```

The module is plain JavaScript, one file per concern:

| File                   | Responsibility                                                     |
| ---------------------- | ------------------------------------------------------------------ |
| `src/main.js`          | Instance class: config, lifecycle, polling, dynamic dropdowns      |
| `src/api.js`           | HTTP client — single `request()` helper, bearer auth, typed errors |
| `src/actions.js`       | Action definitions                                                 |
| `src/feedbacks.js`     | Boolean feedbacks (read from cached status)                        |
| `src/variables.js`     | Variable definitions + value/formatting helpers                    |
| `src/presets.js`       | Preset pack (layered buttons with a simple fallback each)          |
| `src/preset-design.js` | Palette and drawing helpers for the presets                        |

## Screenshots

**Connection settings** — host, port, API token and optional Bonjour discovery:

![Connection configuration](docs/config.png)

**Preset pack** — drag any of these onto a button; feedbacks light live. Red marks the clip on air, blue the next one, amber a warning.

![Preset pack](docs/presets.png)

**Example page** built entirely from the presets, with Elephants Dream on air and 18 seconds left: the countdowns have turned amber and Tears of Steel is outlined as next.

![Example button page](docs/buttons.png)

## Support

Report a problem or ask for a feature in [GitHub issues](https://github.com/mknerr/companion-module-foshow/issues), or email support@foshow.app.

## License

[MIT](./LICENSE)
