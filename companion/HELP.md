## FoShow

Control the **FoShow** macOS broadcast playout application from Bitfocus Companion over its HTTP/JSON control surface.

### Configuration

| Field                  | Description                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Host / IP**          | Address of the Mac running FoShow (e.g. `192.168.0.12`, or `127.0.0.1` when Companion runs on the same Mac).                            |
| **Port**               | FoShow API port. Default `7878`.                                                                                                        |
| **API token**          | Bearer token from FoShow's **Settings → Remote Control**. Sent as `Authorization: Bearer <token>` on every call.                        |
| **Poll interval (ms)** | How often Companion requests `/status`. Default `250`, minimum `100`.                                                                   |
| **Auto-discover**      | Optionally pick a FoShow instance advertised on the LAN via Bonjour (`_foshow._tcp`). When a device is selected it overrides Host/Port. |

The connection turns **green (OK)** once `/status` is read successfully; the Companion log then shows the FoShow version. A bad/missing token shows as **Bad config (401)**; an unreachable host shows as **Connection failure** while Companion retries with a backoff up to 5 seconds. Commands refused because FoShow is locked out are logged but do not change the connection state.

### Actions

| Action                   | Notes                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Play / Pause / Toggle    | Transport control.                                                                                                            |
| Stop                     | Stop and reset the current item to its start.                                                                                 |
| Next / Previous          | Move between playlist items.                                                                                                  |
| Jump to In / Out-point   | Seek to the current item's trimmed in- or out-point.                                                                          |
| Cue Clip                 | Dropdown of the current playlist's items by position (kept in sync by polling). Custom values are a 0-based index.            |
| Cue Clip by Name         | Matches the file name (case-insensitive, extension optional, unique prefix ok). Survives reordering.                          |
| Seek (seconds)           | Jump to a position in the current item.                                                                                       |
| Set Volume               | Master output volume, 0–100 %.                                                                                                |
| Set Mute / Toggle Mute   | Master audio mute.                                                                                                            |
| Fade to Black            | DSK fade out. Duration in seconds (default `1.0`).                                                                            |
| Restore from Black       | Fade back in. Duration in seconds (default `0.5`).                                                                            |
| Switch Playlist          | Dropdown of all playlists (kept in sync by polling). Custom values are a playlist UUID.                                       |
| Switch Playlist by Name  | Text input; variables such as `$(internal:custom_show)` are resolved before sending. Case-insensitive, unique prefix ok.      |
| Next / Previous Playlist | Step through the show's playlists. Does not wrap.                                                                             |
| Playlist Loop            | Toggle / On / Off for the current playlist.                                                                                   |
| Lockout                  | Toggle / On / Off. While locked FoShow refuses every transport, cue, audio and DSK command (keyboard included) with HTTP 423. |

### Feedbacks

Use these to style buttons. All read from the most recent poll — they do not make extra requests.

- **Playback is running** – green while playing.
- **Output is faded to black** – red while blacked out.
- **Transition in progress** – amber during a crossfade.
- **Ready to play** – green when a clip is cued and ready.
- **Audio is muted** – amber while master audio is muted.
- **Clip is on-air** – true when the item at the given index is current (for clip-grid layouts).
- **Playlist is loaded** – true when the selected playlist is current (for playlist-row pages).
- **Lockout is on** – red while FoShow is in lockout mode.
- **Playlist loop is on** – green when the current playlist loops.
- **Time remaining is below** – true when fewer than N seconds remain in the current clip (optionally only while playing). Flash a warning as the hand-off approaches.

### Variables

| Variable                 | Meaning                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| `is_playing`             | 1 while playing                                                                                 |
| `is_blacked_out`         | 1 while the DSK is faded to black                                                               |
| `is_transitioning`       | 1 during a crossfade                                                                            |
| `is_ready_to_play`       | 1 when a clip is cued and ready                                                                 |
| `is_muted`               | 1 while master audio is muted                                                                   |
| `is_locked`              | 1 while lockout is engaged                                                                      |
| `playlist_loops`         | 1 when the current playlist loops                                                               |
| `master_volume`          | Master volume, 0–100                                                                            |
| `current_item_index`     | 0-based index of the current item                                                               |
| `current_clip_name`      | File name of the current clip                                                                   |
| `current_playlist_name`  | Name of the loaded playlist                                                                     |
| `current_time`           | Playhead position, `m:ss` (or `h:mm:ss` past an hour)                                           |
| `duration`               | Current item duration, same format                                                              |
| `time_remaining`         | Time left in the current item, same format                                                      |
| `time_remaining_seconds` | Time left as a raw number of seconds                                                            |
| `next_clip_name`         | Clip FoShow will advance to (honours playlist loop); empty at the end of a non-looping playlist |
| `next_item_index`        | 0-based index of the next item, `-1` if none                                                    |
| `current_end_action`     | `advance`, `loopItem`, `holdLastFrame` or `fadeToBlack`                                         |
| `active_channel`         | Active A/B player channel (`a` or `b`)                                                          |

### Presets

**Transport & DSK**: Play, Pause, Play/Pause toggle (lit by the playing feedback), Stop, Next, Previous, Fade to Black (lit red when active), Restore from Black, and a text-only **Now Playing** button showing the current clip name and time remaining.

**Audio**: Mute toggle (lit red while muted) and Volume 100 / 75 / 50 / 0 %.

**Playlist**: Next/Previous Playlist, a Loop toggle (lit green while looping), and a **Next Up** text button that shows the next clip and the countdown, turning red in the last 10 seconds.

**Safety**: a **LOCK** toggle that lights red while lockout is engaged.

Requires FoShow with the September 2026 API additions (`/cue/byName`, `/playlist/*`, `/lockout`); older builds answer 404 to those actions but everything else keeps working.
