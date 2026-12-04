## FoShow

Control the **FoShow** macOS broadcast playout application from Bitfocus Companion over its HTTP/JSON control surface.

### Configuration

| Field                  | Description                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Host / IP**          | Name or address of the Mac running FoShow (e.g. `studio-mac.local` or `192.168.0.12`, or `127.0.0.1` when Companion runs on the same Mac). |
| **Port**               | FoShow API port. Default `7878`.                                                                                                           |
| **API token**          | Bearer token from FoShow's **Settings → Remote Control**. Sent as `Authorization: Bearer <token>` on every call.                           |
| **Poll interval (ms)** | How often Companion requests `/status`. Default `250`, minimum `100`.                                                                      |
| **Auto-discover**      | Optionally pick a FoShow instance advertised on the LAN via Bonjour (`_foshow._tcp`). When a device is selected it overrides Host/Port.    |

The connection turns **green (OK)** once `/status` is read successfully; the Companion log then shows the FoShow version. A bad/missing token shows as **Bad config (401)**; an unreachable host shows as **Connection failure** while Companion retries with a backoff up to 5 seconds. Commands refused because FoShow is locked out are logged but do not change the connection state.

### Actions

| Action                   | Notes                                                                                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Take                     | Off air, plays the cued clip. While a clip is on air, takes the next clip with its own transition; never pauses. FoShow ignores a take during a transition or a second take within half a second. |
| Play / Pause / Toggle    | Transport control. While a clip is on air, Play/Pause pauses it; use Take to go to the next clip.                                                                                                 |
| Stop                     | Stop and reset the current item to its start.                                                                                                                                                     |
| Next / Previous          | Next cuts to the next clip: the one chosen with Cue while on air, else the following item. Previous cuts back one.                                                                                |
| Jump to In / Out-point   | Seek to the current item's trimmed in- or out-point.                                                                                                                                              |
| Cue Clip                 | Current playlist's items by position (synced by polling); custom values are a 0-based index. On air, sets the next clip.                                                                          |
| Cue Clip by Name         | Matches the file name (case-insensitive, extension optional, unique prefix ok). Survives reordering.                                                                                              |
| Cue Clip by ID           | Current playlist's items, matched by item ID. Survives reordering and renaming; custom values are an item ID.                                                                                     |
| Seek (seconds)           | Jump to a position in the current item.                                                                                                                                                           |
| Set Volume               | Master output volume, 0–100 %.                                                                                                                                                                    |
| Adjust Volume            | Raise or lower the volume by a step (negative lowers), held between 0 and 100. Made for rotary encoders and up/down keys.                                                                         |
| Set Mute / Toggle Mute   | Master audio mute.                                                                                                                                                                                |
| Fade to Black            | DSK fade out. Duration in seconds (default `1.0`).                                                                                                                                                |
| Restore from Black       | Fade back in. Duration in seconds (default `0.5`).                                                                                                                                                |
| Switch Playlist          | Dropdown of all playlists (kept in sync by polling). Custom values are a playlist UUID.                                                                                                           |
| Switch Playlist by Name  | Text input; variables such as `$(internal:custom_show)` are resolved before sending. Case-insensitive, unique prefix ok.                                                                          |
| Next / Previous Playlist | Step through the show's playlists. Does not wrap.                                                                                                                                                 |
| Playlist Loop            | Toggle / On / Off for the current playlist.                                                                                                                                                       |
| Lockout                  | Toggle / On / Off. While locked FoShow refuses every transport, cue, audio and DSK command (keyboard included) with HTTP 423.                                                                     |

### Feedbacks

Use these to style buttons. All read from the most recent poll — they do not make extra requests.

- **Playback is running** – red (on air) while playing.
- **A clip is on air** – red while program shows a clip, playing or paused on a frame; off while program is black and a clip is only cued. While on air, Cue chooses the next clip and Take takes it.
- **Output is faded to black** – amber while blacked out.
- **Transition in progress** – amber during a crossfade.
- **Ready to play** – green when a clip is cued and ready.
- **Audio is muted** – amber while master audio is muted.
- **Clip is on-air** – true when the item at the given index is current (for clip-grid layouts).
- **Playlist is loaded** – true when the selected playlist is current (for playlist-row pages).
- **Lockout is on** – amber while FoShow is in lockout mode.
- **Playlist loop is on** – inverted (ink) when the current playlist loops.
- **Time remaining is below** – true when fewer than N seconds remain in the current clip (optionally only while playing). Flash a warning as the hand-off approaches.

### Variables

| Variable                          | Meaning                                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `is_playing`                      | 1 while playing                                                                                |
| `is_on_air`                       | 1 while a clip is on program, playing or paused                                                |
| `is_blacked_out`                  | 1 while the DSK is faded to black                                                              |
| `is_transitioning`                | 1 during a crossfade                                                                           |
| `is_ready_to_play`                | 1 when a clip is cued and ready                                                                |
| `is_muted`                        | 1 while master audio is muted                                                                  |
| `is_locked`                       | 1 while lockout is engaged                                                                     |
| `playlist_loops`                  | 1 when the current playlist loops                                                              |
| `master_volume`                   | Master volume, 0–100                                                                           |
| `current_item_index`              | 0-based index of the current item                                                              |
| `current_clip_name`               | File name of the current clip                                                                  |
| `current_playlist_name`           | Name of the loaded playlist                                                                    |
| `current_time`                    | Playhead position, `m:ss` (or `h:mm:ss` past an hour)                                          |
| `duration`                        | Current item duration, same format                                                             |
| `time_remaining`                  | Time left in the current item, same format                                                     |
| `time_remaining_seconds`          | Time left as a raw number of seconds                                                           |
| `next_clip_name`                  | Clip FoShow will advance to (honors playlist loop); empty at the end of a non-looping playlist |
| `next_item_index`                 | 0-based index of the next item, `-1` if none                                                   |
| `current_end_action`              | `advance`, `loopItem`, `holdLastFrame` or `fadeToBlack`                                        |
| `active_channel`                  | Active A/B player channel (`a` or `b`)                                                         |
| `current_time_seconds`            | Time elapsed in the clip, in seconds                                                           |
| `clip_length_seconds`             | Clip length between its in and out points, in seconds                                          |
| `clip_progress`                   | How far through the clip, 0–100                                                                |
| `item_number`                     | 1-based number of the current item (0 if the playlist is empty)                                |
| `item_count`                      | Items in the current playlist                                                                  |
| `playlist_items`                  | Clip filenames in running order, as an array for expressions: `$(FoShow:playlist_items)[0]`    |
| `playlist_time_remaining`         | Time left to the end of the playlist (`m:ss` or `h:mm:ss`), counting the clips after this one  |
| `playlist_time_remaining_seconds` | The same, in seconds                                                                           |
| `playlist_progress`               | How far through the playlist, 0–100                                                            |

### Presets

The presets need Companion 5.1. They are layered buttons in FoShow's own look: charcoal keys, controls in neutral ink, and color only as a signal — **red** on air, **green** ready, **amber** warning, **blue** next. Each also carries a plain text version for hosts that can't draw layered buttons. Buttons that need explaining (the countdowns, the hold-to-confirm keys, the dial) come with notes, which Companion shows in the button's **Notes**.

**Countdowns**: **Clip countdown** (the clip name, time left and a progress bar), **Clip countdown ring** (for dials and the Stream Deck + display), **Elapsed and remaining**, **Playlist countdown** (time to the end of the playlist and the item number) and **Next up** (the next clip in a blue outline that flashes as the hand-off nears). The countdowns turn amber, then red and flashing, as time runs out. Change the thresholds on the button: they are its `warn` and `danger` local variables, in seconds.

**Transport & DSK**: **Take** (a red key with the clip a press goes to: the next clip on air, the cued clip off air; dimmed when there is nothing to take), Play/Pause (the icon shows what a press will do; the key turns red while playing and reads PAUSED while a paused clip is still on air), Play (green when a clip is cued and ready), Pause, Stop, **Stop (hold to confirm)** which stops only after a 0.6 s hold, Previous, Next (with the next clip's name), Fade to Black (amber while black), Restore from Black (dimmed until there is something to restore), and **Fade to Black / Restore** on one key.

**Cue clips**: one key per clip number, 1 to 16. Each shows its clip's name from the current playlist and cues it. Off air that loads the clip ready on black; while a clip is on air, it makes that clip the next one and program carries on, and Take or Next goes to it. The clip on air carries a red tally and the next clip a blue outline. The clip number is the `slot` local variable.

**Audio**: a **Volume dial** for rotary encoders (turn to change the volume, press to mute; the ring shows the level, and a faster turn moves it further), Mute toggle, Volume down / up, and Volume 100 / 75 / 50 / 0 % (outlined while that level is set). The dial and the step keys keep their step in the `step` local variable.

**Playlist**: Playlist position (name, item number and a position bar), Previous/Next Playlist, and the Loop toggle.

**Safety**: the **Lockout** toggle (amber while locked), and **Lockout (tap to lock, hold to unlock)**, which locks on a tap but needs a 1.5 s hold to unlock.

Requires FoShow with the September 2026 API additions (`/cue/byName`, `/playlist/*`, `/lockout`); older builds answer 404 to those actions but everything else keeps working. Take, cueing the next clip while on air and the **A clip is on air** feedback need FoShow from December 2026; with older builds Take acts as Play, Cue stops and loads, and on air follows playback.

### Support

Report a problem at [github.com/mknerr/companion-module-foshow/issues](https://github.com/mknerr/companion-module-foshow/issues), or email support@foshow.app.
