/**
 * Action definitions.
 *
 * Each callback delegates the actual HTTP call to `self.doAction()`, which owns
 * error handling, connection-state updates, and a quick post-command refresh.
 *
 * The "Cue Clip" and "Switch Playlist" dropdowns are populated from polled state
 * via `self.getClipChoices()` / `self.getPlaylistChoices()`; the instance
 * re-runs `updateActions()` whenever that state changes so the choices stay current.
 */

module.exports = function UpdateActions(self) {
	const clipChoices = self.getClipChoices()
	const nameChoices = self.getClipNameChoices()
	const idChoices = self.getClipIdChoices()
	const playlistChoices = self.getPlaylistChoices()

	self.setActionDefinitions({
		play: {
			name: 'Play',
			options: [],
			callback: () => self.doAction((api) => api.play()),
		},

		take: {
			name: 'Take',
			description:
				'Off air, play the cued clip. While a clip is on air, take the next clip with its own transition. Never pauses; FoShow ignores a take during a transition or a second take within half a second.',
			options: [],
			callback: () => self.doAction((api) => api.take()),
		},

		pause: {
			name: 'Pause',
			options: [],
			callback: () => self.doAction((api) => api.pause()),
		},

		toggle: {
			name: 'Play/Pause Toggle',
			options: [],
			callback: () => self.doAction((api) => api.toggle()),
		},

		next: {
			name: 'Next item',
			description: 'Cut to the next clip: the one chosen with Cue while on air, or else the following item.',
			options: [],
			callback: () => self.doAction((api) => api.next()),
		},

		previous: {
			name: 'Previous item',
			options: [],
			callback: () => self.doAction((api) => api.previous()),
		},

		stop: {
			name: 'Stop',
			options: [],
			callback: () => self.doAction((api) => api.stop()),
		},

		jumpToIn: {
			name: 'Jump to In-point',
			options: [],
			callback: () => self.doAction((api) => api.jumpToIn()),
		},

		jumpToOut: {
			name: 'Jump to Out-point',
			options: [],
			callback: () => self.doAction((api) => api.jumpToOut()),
		},

		cueByName: {
			name: 'Cue Clip by Name',
			description:
				'Off air, load the clip ready on black. While a clip is on air, make it the next clip without touching program.',
			options: [
				{
					id: 'name',
					type: 'dropdown',
					label: 'Clip',
					default: nameChoices[0]?.id ?? '',
					choices: nameChoices,
					allowCustom: true,
					tooltip:
						'Matched by file name, case-insensitive; the extension is optional and a unique prefix is enough. Survives reordering, unlike Cue Clip.',
				},
			],
			callback: (event) => self.doAction((api) => api.cueByName(String(event.options.name))),
		},

		cueById: {
			name: 'Cue Clip by ID',
			description:
				'Off air, load the clip ready on black. While a clip is on air, make it the next clip without touching program.',
			options: [
				{
					id: 'id',
					type: 'dropdown',
					label: 'Clip',
					default: idChoices[0]?.id ?? '',
					choices: idChoices,
					allowCustom: true,
					tooltip:
						'Items from the current playlist, matched by their ID: survives reordering and renaming, but not removing and re-adding the clip, or another playlist. Custom values are treated as an item ID.',
				},
			],
			callback: (event) => self.doAction((api) => api.cueById(String(event.options.id))),
		},

		cue: {
			name: 'Cue Clip',
			description:
				'Off air, load the clip ready on black. While a clip is on air, make it the next clip without touching program.',
			options: [
				{
					id: 'index',
					type: 'dropdown',
					label: 'Clip',
					default: clipChoices[0]?.id ?? 0,
					choices: clipChoices,
					allowCustom: true,
					tooltip: 'Items from the current playlist. Custom values are treated as a 0-based index.',
				},
			],
			callback: (event) => self.doAction((api) => api.cue(Number(event.options.index))),
		},

		seek: {
			name: 'Seek (seconds)',
			options: [
				{
					id: 'time',
					type: 'number',
					label: 'Position (seconds)',
					default: 0,
					min: 0,
					max: 86400,
					step: 1,
				},
			],
			callback: (event) => self.doAction((api) => api.seek(Number(event.options.time))),
		},

		fadeToBlack: {
			name: 'Fade to Black',
			options: [
				{
					id: 'duration',
					type: 'number',
					label: 'Duration (seconds)',
					default: 1.0,
					min: 0,
					max: 60,
					step: 0.1,
				},
			],
			callback: (event) => self.doAction((api) => api.fadeToBlack(Number(event.options.duration))),
		},

		clearBlack: {
			name: 'Restore from Black',
			options: [
				{
					id: 'duration',
					type: 'number',
					label: 'Duration (seconds)',
					default: 0.5,
					min: 0,
					max: 60,
					step: 0.1,
				},
			],
			callback: (event) => self.doAction((api) => api.clearBlack(Number(event.options.duration))),
		},

		setVolume: {
			name: 'Set Volume',
			options: [
				{
					id: 'volume',
					type: 'number',
					label: 'Volume (0–100)',
					default: 100,
					min: 0,
					max: 100,
					step: 1,
					tooltip: 'Master output volume as a percentage.',
				},
			],
			callback: (event) => self.doAction((api) => api.setVolume(Number(event.options.volume) / 100)),
		},

		adjustVolume: {
			name: 'Adjust Volume',
			description: 'Raise or lower the master volume by a step. Made for rotary encoders and up/down keys.',
			options: [
				{
					id: 'step',
					type: 'number',
					label: 'Step (percentage points)',
					default: 5,
					min: -100,
					max: 100,
					step: 1,
					tooltip: 'Positive raises, negative lowers. The result is held between 0 and 100.',
				},
			],
			callback: (event) => {
				const next = Math.min(100, Math.max(0, self.volumeBase() + Math.round(Number(event.options.step) || 0)))
				self.volumeTarget = { value: next, at: Date.now() }
				self.setVariableValues({ master_volume: next })
				return self.doAction((api) => api.setVolume(next / 100))
			},
		},

		setMute: {
			name: 'Set Mute',
			options: [
				{
					id: 'mute',
					type: 'checkbox',
					label: 'Muted',
					default: true,
				},
			],
			callback: (event) => self.doAction((api) => api.setMute(Boolean(event.options.mute))),
		},

		toggleMute: {
			name: 'Toggle Mute',
			options: [],
			callback: () => self.doAction((api) => api.toggleMute()),
		},

		switchPlaylist: {
			name: 'Switch Playlist',
			options: [
				{
					id: 'playlist',
					type: 'dropdown',
					label: 'Playlist',
					default: playlistChoices[0]?.id ?? '',
					choices: playlistChoices,
					allowCustom: true,
					tooltip: 'All playlists known to FoShow. Custom values are treated as a playlist UUID.',
				},
			],
			callback: (event) => self.doAction((api) => api.loadPlaylist(String(event.options.playlist))),
		},

		switchPlaylistByName: {
			name: 'Switch Playlist by Name',
			options: [
				{
					id: 'name',
					type: 'textinput',
					label: 'Playlist name',
					default: '',
					useVariables: true,
					tooltip: 'Case-insensitive; a unique prefix is enough.',
				},
			],
			// Companion resolves $(var) references in useVariables fields before the
			// callback runs (module-base 2.x removed context.parseVariablesInString).
			callback: (event) => self.doAction((api) => api.loadPlaylistByName(String(event.options.name ?? '').trim())),
		},

		nextPlaylist: {
			name: 'Next Playlist',
			options: [],
			callback: () => self.doAction((api) => api.nextPlaylist()),
		},

		previousPlaylist: {
			name: 'Previous Playlist',
			options: [],
			callback: () => self.doAction((api) => api.previousPlaylist()),
		},

		setPlaylistLoop: {
			name: 'Playlist Loop',
			options: [
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Loop',
					default: 'toggle',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'On' },
						{ id: 'off', label: 'Off' },
					],
				},
			],
			callback: (event) => self.doAction((api) => api.setPlaylistLoop(modeToValue(event.options.mode))),
		},

		setLockout: {
			name: 'Lockout',
			options: [
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Lockout',
					default: 'toggle',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'On' },
						{ id: 'off', label: 'Off' },
					],
					tooltip:
						'While locked, FoShow ignores every transport, cue, audio and DSK command (keyboard and remote) until unlocked.',
				},
			],
			callback: (event) => self.doAction((api) => api.setLockout(modeToValue(event.options.mode))),
		},
	})
}

/** 'on' → true, 'off' → false, anything else → undefined (toggle). */
function modeToValue(mode) {
	if (mode === 'on') return true
	if (mode === 'off') return false
	return undefined
}
