/**
 * Variable definitions and value computation.
 *
 * Definitions are static; values are recomputed from each polled `/status`
 * snapshot by `buildVariableValues()` and pushed with `setVariableValues()`.
 */

/**
 * Format a number of seconds as `m:ss`, or `h:mm:ss` once it reaches an hour —
 * the way a typical video timer behaves. Returns `00:00` for missing/invalid input.
 *
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatTime(totalSeconds) {
	if (totalSeconds === null || totalSeconds === undefined || Number.isNaN(Number(totalSeconds))) {
		return '00:00'
	}

	const sign = totalSeconds < 0 ? '-' : ''
	const whole = Math.floor(Math.abs(Number(totalSeconds)))
	const hours = Math.floor(whole / 3600)
	const minutes = Math.floor((whole % 3600) / 60)
	const seconds = whole % 60

	const pad = (n) => String(n).padStart(2, '0')

	if (hours > 0) {
		return `${sign}${hours}:${pad(minutes)}:${pad(seconds)}`
	}
	return `${sign}${minutes}:${pad(seconds)}`
}

/**
 * The current item's filename, or '' when nothing is cued.
 * @param {object|null} status
 * @returns {string}
 */
function currentClipName(status) {
	const items = status?.currentPlaylist?.items
	if (!Array.isArray(items)) return ''
	if (typeof status.currentItemFileName === 'string') return status.currentItemFileName
	const item = items.find((i) => i.order === status.currentItemIndex) ?? items[status.currentItemIndex]
	return item?.fileName ?? ''
}

/**
 * The current playlist's items in running order.
 * @param {object|null} status
 * @returns {object[]}
 */
function orderedItems(status) {
	const items = status?.currentPlaylist?.items
	if (!Array.isArray(items)) return []
	return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

/** Round to one decimal place, so variables don't churn on sub-frame jitter. */
function round1(n) {
	return Math.round(Number(n) * 10) / 10
}

/**
 * Timing derived from a status snapshot: clip progress, and the time left in
 * the playlist up to its last item.
 *
 * `currentTime` and `timeRemaining` are both measured inside the clip's in and
 * out points, so their sum is the trimmed length of the clip.
 *
 * @param {object} status
 */
function timing(status) {
	const elapsed = Math.max(0, Number(status.currentTime) || 0)
	const remaining = Math.max(0, Number(status.timeRemaining) || 0)
	const length = elapsed + remaining
	const items = orderedItems(status)
	const current = status.currentItemIndex ?? 0
	const after = items
		.filter((i) => (i.order ?? 0) > current)
		.reduce((sum, i) => sum + Math.max(0, Number(i.trimmedDuration) || 0), 0)
	const playlistRemaining = items.length ? remaining + after : 0
	const playlistTotal = Number(status.currentPlaylist?.totalDuration) || 0
	return {
		elapsed,
		remaining,
		length,
		clipProgress: length > 0 ? Math.min(100, (elapsed / length) * 100) : 0,
		playlistRemaining,
		playlistProgress:
			playlistTotal > 0 ? Math.min(100, Math.max(0, ((playlistTotal - playlistRemaining) / playlistTotal) * 100)) : 0,
		itemCount: items.length,
		itemNames: items.map((i) => i.fileName ?? ''),
	}
}

/**
 * Compute the full variable value map from a polled status snapshot.
 * When `status` is null (disconnected) sensible empty/zero values are returned.
 *
 * @param {object|null} status
 * @returns {Record<string, string|number>}
 */
function buildVariableValues(status) {
	if (!status) {
		return {
			is_playing: 0,
			is_on_air: 0,
			is_blacked_out: 0,
			is_transitioning: 0,
			is_muted: 0,
			is_ready_to_play: 0,
			is_locked: 0,
			playlist_loops: 0,
			master_volume: 100,
			current_item_index: 0,
			current_clip_name: '',
			current_playlist_name: '',
			current_time: '00:00',
			duration: '00:00',
			time_remaining: '00:00',
			time_remaining_seconds: 0,
			next_clip_name: '',
			next_item_index: -1,
			current_end_action: '',
			active_channel: '',
			current_time_seconds: 0,
			clip_length_seconds: 0,
			clip_progress: 0,
			item_number: 0,
			item_count: 0,
			playlist_items: [],
			playlist_time_remaining: '00:00',
			playlist_time_remaining_seconds: 0,
			playlist_progress: 0,
		}
	}

	const t = timing(status)

	return {
		is_playing: status.isPlaying ? 1 : 0,
		// Older FoShow builds don't report isOnAir; playing is the closest they say.
		is_on_air: (status.isOnAir ?? status.isPlaying) ? 1 : 0,
		is_blacked_out: status.isBlackedOut ? 1 : 0,
		is_transitioning: status.isTransitioning ? 1 : 0,
		is_muted: status.isMuted ? 1 : 0,
		is_ready_to_play: status.isReadyToPlay ? 1 : 0,
		is_locked: status.isLocked ? 1 : 0,
		playlist_loops: status.currentPlaylist?.loops ? 1 : 0,
		master_volume: Math.round((status.masterVolume ?? 1) * 100),
		current_item_index: status.currentItemIndex ?? 0,
		current_clip_name: currentClipName(status),
		current_playlist_name: status.currentPlaylist?.name ?? '',
		current_time: formatTime(status.currentTime),
		duration: formatTime(status.duration),
		time_remaining: formatTime(status.timeRemaining),
		time_remaining_seconds: status.timeRemaining ?? 0,
		next_clip_name: status.nextItemFileName ?? '',
		next_item_index: typeof status.nextItemIndex === 'number' ? status.nextItemIndex : -1,
		current_end_action: status.currentEndAction ?? '',
		active_channel: status.activeChannel ?? '',
		current_time_seconds: round1(t.elapsed),
		clip_length_seconds: round1(t.length),
		clip_progress: round1(t.clipProgress),
		item_number: t.itemCount ? (status.currentItemIndex ?? 0) + 1 : 0,
		item_count: t.itemCount,
		playlist_items: t.itemNames,
		playlist_time_remaining: formatTime(t.playlistRemaining),
		playlist_time_remaining_seconds: round1(t.playlistRemaining),
		playlist_progress: round1(t.playlistProgress),
	}
}

module.exports = function UpdateVariableDefinitions(self) {
	self.setVariableDefinitions({
		is_playing: { name: 'Playing (0/1)' },
		is_on_air: { name: 'Clip on air, playing or paused (0/1)' },
		is_blacked_out: { name: 'Blacked out (0/1)' },
		is_transitioning: { name: 'Transitioning (0/1)' },
		is_muted: { name: 'Muted (0/1)' },
		is_ready_to_play: { name: 'Ready to play (0/1)' },
		is_locked: { name: 'Lockout on (0/1)' },
		playlist_loops: { name: 'Playlist loops (0/1)' },
		master_volume: { name: 'Master volume (0–100)' },
		current_item_index: { name: 'Current item index (0-based)' },
		current_clip_name: { name: 'Current clip filename' },
		current_playlist_name: { name: 'Current playlist name' },
		current_time: { name: 'Current time (m:ss or h:mm:ss)' },
		duration: { name: 'Current item duration (m:ss or h:mm:ss)' },
		time_remaining: { name: 'Time remaining (m:ss or h:mm:ss)' },
		time_remaining_seconds: { name: 'Time remaining (raw seconds)' },
		next_clip_name: { name: 'Next clip filename (empty at end of playlist)' },
		next_item_index: { name: 'Next item index (0-based, -1 if none)' },
		current_end_action: { name: 'Current clip end action (advance/loopItem/holdLastFrame/fadeToBlack)' },
		active_channel: { name: 'Active channel (a/b)' },
		current_time_seconds: { name: 'Time elapsed in the clip (seconds)' },
		clip_length_seconds: { name: 'Clip length between its in and out points (seconds)' },
		clip_progress: { name: 'Clip progress (0–100)' },
		item_number: { name: 'Current item number (1-based, 0 if the playlist is empty)' },
		item_count: { name: 'Items in the current playlist' },
		playlist_items: { name: 'Clip filenames in running order (array, for expressions)' },
		playlist_time_remaining: { name: 'Time left to the end of the playlist (m:ss or h:mm:ss)' },
		playlist_time_remaining_seconds: { name: 'Time left to the end of the playlist (seconds)' },
		playlist_progress: { name: 'Playlist progress (0–100)' },
	})
}

module.exports.buildVariableValues = buildVariableValues
module.exports.formatTime = formatTime
