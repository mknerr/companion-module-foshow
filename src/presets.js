/**
 * The preset pack.
 *
 * Uses the sectioned preset API: `setPresetDefinitions(structure, presets)`,
 * where `structure` lists sections referencing preset ids (or groups of them)
 * and `presets` is the id → definition map. Drawing helpers and the palette are
 * in `preset-design.js`.
 *
 * Preset ids are stable: Companion 5.1 keeps buttons linked to the preset they
 * were placed from and updates them when the module updates. A preset that
 * existed before the layered redesign keeps its id and what it does when
 * pressed; behavior that differs (hold to stop, hold to unlock, the combined
 * fade button) is a new preset alongside it.
 */

const {
	C,
	hex,
	expr,
	v,
	local,
	PLAYING,
	ON_AIR,
	background,
	tally,
	frame,
	text,
	caption,
	bar,
	ring,
	square,
	icons,
	set,
	preset,
} = require('./preset-design')

const action = (actionId, options = {}) => ({ actionId, options })
const fb = (feedbackId, styleOverrides, extra = {}) => ({ feedbackId, options: {}, styleOverrides, ...extra })
const simpleFb = (feedbackId, style, extra = {}) => ({ feedbackId, options: {}, style, ...extra })

// --- Countdowns ---------------------------------------------------------------

/**
 * The local variables a countdown keeps on its button: two thresholds the
 * operator can change there (presets can only carry plain local variables in
 * module-base 2.2, so the state built from them is inlined into each expression).
 */
function countdownLocals(warn, danger) {
	return [
		{
			variableType: 'simple',
			variableName: 'warn',
			startupValue: warn,
			headline: 'Turn amber with this many seconds left',
		},
		{
			variableType: 'simple',
			variableName: 'danger',
			startupValue: danger,
			headline: 'Turn red and flash with this many seconds left',
		},
	]
}

/**
 * Colors for a countdown counting `secondsVariable` down.
 * State: 0 stopped, 1 on air, 2 warning (amber), 3 final seconds (red, flashing).
 */
function countdownStyle(secondsVariable) {
	const left = v(secondsVariable)
	const state = `(!(${PLAYING}) ? 0 : ${left} <= ${local('danger')} ? 3 : ${left} <= ${local('warn')} ? 2 : 1)`
	const pick = (stopped, onAir, warning, final) =>
		expr(
			`${state} == 3 ? ${hex(final)} : ${state} == 2 ? ${hex(warning)} : ${state} == 1 ? ${hex(onAir)} : ${hex(stopped)}`,
		)
	return {
		/** The figure: ink on air, amber when warning, red at the end, dimmer when stopped. */
		time: pick(C.ink2, C.ink, C.warn, C.onair),
		/** Progress fill: FoShow's blue on air, then the same signals as the figure. */
		fill: pick(C.rule2, C.accent, C.warn, C.onair),
		/** In the final seconds the background pulses with the on-air wash. */
		background: expr(`${state} == 3 && blink(1000) ? ${hex(C.onairWash)} : ${hex(C.paper2)}`),
	}
}

const clipStyle = countdownStyle('time_remaining_seconds')

/** Button notes for a countdown; Companion copies them to the button's Notes. */
const countdownNotes = (what) =>
	`Counts down ${what}. It turns amber with "warn" seconds left, then red and flashing with "danger" seconds left. ` +
	"Change both thresholds in this button's local variables."
const playlistStyle = countdownStyle('playlist_time_remaining_seconds')

/** Show a name, or a dash when there is none. */
const nameOrDash = (variable, empty = '—') => expr(`${v(variable)} == '' ? '${empty}' : ${v(variable)}`)

const countdownSimpleFeedbacks = (warn, danger) => [
	simpleFb(
		'timeRemainingBelow',
		{ bgcolor: C.warn, color: C.mark },
		{ options: { seconds: warn, onlyWhilePlaying: true } },
	),
	simpleFb(
		'timeRemainingBelow',
		{ bgcolor: C.onairFill, color: C.ink },
		{ options: { seconds: danger, onlyWhilePlaying: true } },
	),
]

/** There is a clip after this one. */
const HAS_NEXT = `(${v('next_item_index')} >= 0)`
/** The hand-off is close: on air, with a clip to follow and under the button's `warn` seconds. */
const STANDBY = `(${HAS_NEXT} && ${PLAYING} && ${v('time_remaining_seconds')} <= ${local('warn')})`

function countdownPresets() {
	return {
		// Was "Now Playing (text)": the same job, drawn as a countdown.
		nowPlaying: preset({
			name: 'Clip countdown',
			notes: countdownNotes('the clip on air'),
			keywords: ['now playing', 'time remaining', 'countdown', 'progress', 'clock'],
			localVariables: countdownLocals(30, 10),
			elements: [
				background(clipStyle.background),
				tally(expr(ON_AIR)),
				caption('clip', 'Clip name', nameOrDash('current_clip_name', 'NO CLIP'), 6, { size: 80, weight: 'normal' }),
				text('time', 'Time remaining', `-${v('time_remaining')}`, {
					y: 26,
					height: 44,
					size: 88,
					mono: true,
					color: clipStyle.time,
				}),
				bar('progress', 'Clip progress', expr(v('clip_progress')), { y: 80, color: clipStyle.fill }),
			],
			simple: {
				text: `${v('current_clip_name')}\\n-${v('time_remaining')}`,
				feedbacks: countdownSimpleFeedbacks(30, 10),
			},
		}),

		countdownRing: preset({
			name: 'Clip countdown ring',
			notes: countdownNotes('the clip on air'),
			keywords: ['dial', 'ring', 'encoder', 'stream deck +', 'time remaining', 'countdown'],
			localVariables: countdownLocals(30, 10),
			elements: [
				background(clipStyle.background),
				tally(expr(ON_AIR)),
				square('dial', 'Dial', [
					ring('ring', 'Time left in the clip', expr(v('time_remaining_seconds')), {
						max: expr(`max(1, ${v('clip_length_seconds')})`),
						color: clipStyle.fill,
					}),
					text('time', 'Time remaining', v('time_remaining'), {
						x: 20,
						y: 34,
						width: 60,
						height: 26,
						size: 90,
						mono: true,
						color: clipStyle.time,
					}),
					caption('clip', 'Clip name', nameOrDash('current_clip_name', 'NO CLIP'), 62, {
						x: 26,
						width: 48,
						height: 12,
						weight: 'normal',
					}),
				]),
			],
			simple: {
				text: `-${v('time_remaining')}`,
				feedbacks: countdownSimpleFeedbacks(30, 10),
			},
		}),

		clipTimes: preset({
			name: 'Elapsed and remaining',
			notes: countdownNotes('the clip on air'),
			keywords: ['elapsed', 'time remaining', 'progress', 'position'],
			localVariables: countdownLocals(30, 10),
			elements: [
				background(clipStyle.background),
				tally(expr(ON_AIR)),
				caption('clip', 'Clip name', nameOrDash('current_clip_name', 'NO CLIP'), 6, { size: 80, weight: 'normal' }),
				text('elapsed', 'Time elapsed', v('current_time'), {
					x: 9,
					y: 30,
					width: 41,
					height: 22,
					size: 90,
					mono: true,
					color: C.ink2,
					halign: 'left',
				}),
				text('remaining', 'Time remaining', `-${v('time_remaining')}`, {
					x: 50,
					y: 30,
					width: 42,
					height: 22,
					size: 90,
					mono: true,
					color: clipStyle.time,
					halign: 'right',
				}),
				caption('elapsedLabel', 'Elapsed label', 'IN', 54, { x: 9, width: 41, height: 10, halign: 'left' }),
				caption('remainingLabel', 'Remaining label', 'LEFT', 54, {
					x: 50,
					width: 42,
					height: 10,
					halign: 'right',
				}),
				bar('progress', 'Clip progress', expr(v('clip_progress')), {
					y: 74,
					height: 12,
					color: clipStyle.fill,
					marker: true,
				}),
			],
			simple: {
				text: `${v('current_time')}\\n-${v('time_remaining')}`,
				feedbacks: countdownSimpleFeedbacks(30, 10),
			},
		}),

		playlistCountdown: preset({
			name: 'Playlist countdown',
			notes: countdownNotes('to the end of the playlist'),
			keywords: ['show', 'running order', 'rundown', 'time remaining', 'countdown', 'end'],
			localVariables: countdownLocals(120, 30),
			elements: [
				background(playlistStyle.background),
				tally(expr(ON_AIR)),
				caption('playlist', 'Playlist name', nameOrDash('current_playlist_name', 'NO PLAYLIST'), 6, {
					size: 80,
					weight: 'normal',
				}),
				text('time', 'Time to the end of the playlist', `-${v('playlist_time_remaining')}`, {
					y: 24,
					height: 38,
					size: 88,
					mono: true,
					color: playlistStyle.time,
				}),
				caption('item', 'Item count', `${v('item_number')} / ${v('item_count')}`, 64, { mono: true, height: 12 }),
				bar('progress', 'Playlist progress', expr(v('playlist_progress')), { y: 82, color: playlistStyle.fill }),
			],
			simple: {
				text: `${v('current_playlist_name')}\\n-${v('playlist_time_remaining')}\\n${v('item_number')}/${v('item_count')}`,
			},
		}),

		nextUp: preset({
			name: 'Next up',
			keywords: ['next', 'standby', 'cue', 'hand-off'],
			notes:
				'Shows the clip that plays next. The outline flashes when the clip on air has "warn" seconds left; change it in this button\'s local variables.',
			localVariables: [
				{
					variableType: 'simple',
					variableName: 'warn',
					startupValue: 10,
					headline: 'Flash the standby with this many seconds left',
				},
			],
			elements: [
				background(expr(`${HAS_NEXT} ? ${hex(C.nextWash)} : ${hex(C.paper2)}`)),
				// The site marks the next item with a blue outline; it flashes as the hand-off nears.
				frame('outline', 'Next outline', C.next, expr(`${HAS_NEXT} && (!${STANDBY} || blink(500))`)),
				caption('label', 'Label', expr(`${HAS_NEXT} ? 'NEXT' : 'END'`), 7, {
					color: expr(`${HAS_NEXT} ? ${hex(C.next)} : ${hex(C.muted)}`),
				}),
				text('clip', 'Next clip', nameOrDash('next_clip_name'), { y: 24, height: 44, size: 62 }),
				text('time', 'Time to the hand-off', `in ${v('time_remaining')}`, {
					y: 72,
					height: 16,
					size: 85,
					mono: true,
					color: expr(`${STANDBY} ? ${hex(C.warn)} : ${hex(C.ink2)}`),
					enabled: expr(HAS_NEXT),
				}),
			],
			simple: {
				text: `Next:\\n${v('next_clip_name')}\\nin ${v('time_remaining')}`,
				bgcolor: C.nextWash,
				feedbacks: [
					simpleFb(
						'timeRemainingBelow',
						{ bgcolor: C.warn, color: C.mark },
						{ options: { seconds: 10, onlyWhilePlaying: true } },
					),
				],
			},
		}),
	}
}

// --- Transport & DSK --------------------------------------------------------

/** The layout every transport key shares: an icon above a caption. */
function transportKey({
	name,
	keywords,
	notes,
	icon,
	label,
	extra = [],
	feedbacks = [],
	steps,
	simple,
	tallyOn = false,
}) {
	return preset({
		name,
		keywords,
		notes,
		elements: [
			background(),
			...(tallyOn ? [tally(expr(ON_AIR))] : []),
			square('icon', 'Icon', icon, { x: 15, y: 8, width: 70, height: 56 }),
			caption('label', 'Label', label, 70, { color: C.ink2, height: 16 }),
			...extra,
		],
		feedbacks,
		steps,
		simple,
	})
}

/** Play triangle color: red on air, green when cued and ready, ink otherwise. */
const playColor = expr(`${PLAYING} ? ${hex(C.onair)} : ${v('is_ready_to_play')} == 1 ? ${hex(C.ready)} : ${hex(C.ink)}`)
const BLACK = `${v('is_blacked_out')} == 1`
/** Play label while not playing: PAUSED with a paused clip still on program, else READY or PLAY. */
const IDLE_LABEL = expr(`${ON_AIR} ? 'PAUSED' : ${v('is_ready_to_play')} == 1 ? 'READY' : 'PLAY'`)

/**
 * Nothing for Take to do: locked, nothing loaded, a transition running, or on
 * air with no clip to follow (the same rule as FoShow's web remote).
 */
const NO_TAKE =
	`(${v('is_locked')} == 1 || ${v('item_count')} == 0 || ${v('current_clip_name')} == '' || ` +
	`${v('is_transitioning')} == 1 || (${ON_AIR} && ${v('next_item_index')} < 0))`
/** The clip a take goes to: the next clip on air, the cued clip off air. */
const TAKE_CLIP = expr(
	`${ON_AIR} ? (${v('next_clip_name')} == '' ? '—' : ${v('next_clip_name')}) : (${v('current_clip_name')} == '' ? '—' : ${v('current_clip_name')})`,
)

function transportPresets() {
	return {
		take: preset({
			name: 'Take',
			keywords: ['take', 'next', 'go', 'cut', 'transition', 'roll'],
			notes:
				'Off air, plays the cued clip. While a clip is on air, takes the next clip (the one chosen with Cue, else the following one) with its own transition; it never pauses. Dimmed when there is nothing to take. FoShow ignores a take during a transition or a second take within half a second.',
			elements: [
				background(expr(`${NO_TAKE} ? ${hex(C.onairWash)} : ${hex(C.onairFill)}`)),
				text('label', 'Label', 'TAKE', {
					y: 10,
					height: 44,
					size: 90,
					color: expr(`${NO_TAKE} ? ${hex(C.muted)} : ${hex(C.ink)}`),
				}),
				// What a press goes to: the next clip on air, the cued clip off air.
				caption('clip', 'Clip it takes', TAKE_CLIP, 62, {
					height: 26,
					size: 70,
					weight: 'normal',
					color: expr(`${NO_TAKE} ? ${hex(C.muted)} : ${hex(C.ink)}`),
				}),
			],
			steps: [{ down: [action('take')], up: [] }],
			simple: {
				// Plain text can't switch between the next and the cued clip, so it names neither.
				text: 'TAKE',
				bgcolor: C.onairFill,
				feedbacks: [simpleFb('isTransitioning', { bgcolor: C.onairWash, color: C.muted })],
			},
		}),

		toggle: preset({
			name: 'Play / Pause',
			keywords: ['toggle', 'roll'],
			elements: [
				background(),
				// The icon shows what a press will do: pause while on air, play otherwise.
				square('playIcon', 'Play icon', icons.play(playColor), { x: 15, y: 8, width: 70, height: 56 }),
				square('pauseIcon', 'Pause icon', icons.pause(C.ink), {
					x: 15,
					y: 8,
					width: 70,
					height: 56,
					enabled: false,
				}),
				caption('label', 'Label', IDLE_LABEL, 70, {
					color: C.ink2,
					height: 16,
				}),
			],
			feedbacks: [
				fb('isPlaying', [
					set('background', 'color', C.onairFill),
					set('playIcon', 'enabled', false),
					set('pauseIcon', 'enabled', true),
					set('label', 'text', 'ON AIR'),
					set('label', 'color', C.ink),
				]),
			],
			steps: [{ down: [action('toggle')], up: [] }],
			simple: {
				text: 'Play\\n/\\nPause',
				feedbacks: [simpleFb('isPlaying', { bgcolor: C.onairFill, color: C.ink })],
			},
		}),

		play: transportKey({
			name: 'Play',
			icon: icons.play(playColor),
			label: expr(`${PLAYING} ? 'ON AIR' : ${IDLE_LABEL.value}`),
			tallyOn: true,
			steps: [{ down: [action('play')], up: [] }],
			simple: { text: 'Play', feedbacks: [simpleFb('isPlaying', { bgcolor: C.onairFill, color: C.ink })] },
		}),

		pause: transportKey({
			name: 'Pause',
			icon: icons.pause(C.ink),
			label: 'PAUSE',
			steps: [{ down: [action('pause')], up: [] }],
			simple: { text: 'Pause' },
		}),

		stop: transportKey({
			name: 'Stop',
			icon: icons.stop(C.ink),
			label: 'STOP',
			steps: [{ down: [action('stop')], up: [] }],
			simple: { text: 'Stop' },
		}),

		stopHold: transportKey({
			name: 'Stop (hold to confirm)',
			keywords: ['safe', 'hold', 'long press', 'confirm'],
			notes: "Hold for 0.6 seconds to stop. A tap does nothing, so a stray press can't stop the show.",
			icon: icons.stop(C.ink),
			label: 'HOLD TO STOP',
			feedbacks: [
				fb('internal:buttonPushed', [set('background', 'color', C.paper3), set('label', 'text', 'KEEP HOLDING')]),
			],
			// A tap does nothing; holding for 0.6 s stops, without waiting for the release.
			steps: [{ down: [], up: [], 600: { options: { runWhileHeld: true }, actions: [action('stop')] } }],
			simple: { text: 'Stop\\n(hold)' },
		}),

		next: transportKey({
			name: 'Next item',
			icon: icons.next(C.ink),
			label: 'NEXT',
			extra: [
				caption('nextClip', 'Next clip', v('next_clip_name'), 84, { height: 12, color: C.next, weight: 'normal' }),
			],
			steps: [{ down: [action('next')], up: [] }],
			simple: { text: 'Next\\n▶▶' },
		}),

		previous: transportKey({
			name: 'Previous item',
			icon: icons.previous(C.ink),
			label: 'PREV',
			steps: [{ down: [action('previous')], up: [] }],
			simple: { text: '◀◀\\nPrev' },
		}),

		fadeToBlack: transportKey({
			name: 'Fade to Black',
			keywords: ['ftb', 'dsk', 'black'],
			icon: icons.moon(
				expr(`${BLACK} ? ${hex(C.mark)} : ${hex(C.ink)}`),
				expr(`${BLACK} ? ${hex(C.warn)} : ${hex(C.paper2)}`),
			),
			label: 'FADE TO BLACK',
			feedbacks: [
				fb('isBlackedOut', [
					set('background', 'color', C.warn),
					set('label', 'text', 'BLACK'),
					set('label', 'color', C.mark),
				]),
			],
			steps: [{ down: [action('fadeToBlack', { duration: 1.0 })], up: [] }],
			simple: {
				text: 'Fade to\\nBlack',
				feedbacks: [simpleFb('isBlackedOut', { bgcolor: C.warn, color: C.mark })],
			},
		}),

		clearBlack: transportKey({
			name: 'Restore from Black',
			keywords: ['ftb', 'dsk', 'black', 'restore'],
			icon: icons.sun(C.ink),
			label: 'RESTORE',
			// Only worth pressing while black; dim the rest of the time.
			feedbacks: [fb('isBlackedOut', [set('icon', 'opacity', 35), set('label', 'opacity', 35)], { isInverted: true })],
			steps: [{ down: [action('clearBlack', { duration: 0.5 })], up: [] }],
			simple: { text: 'Restore' },
		}),

		ftbToggle: preset({
			name: 'Fade to Black / Restore',
			keywords: ['ftb', 'dsk', 'black', 'restore', 'toggle'],
			notes: 'Fades to black over 1 second, or restores over 0.5 seconds when the output is already black.',
			elements: [
				background(),
				square('moon', 'Fade icon', icons.moon(C.ink, C.paper2), { x: 15, y: 8, width: 70, height: 56 }),
				square('sun', 'Restore icon', icons.sun(C.mark), { x: 15, y: 8, width: 70, height: 56, enabled: false }),
				caption('label', 'Label', 'FADE TO BLACK', 70, { color: C.ink2, height: 16 }),
			],
			feedbacks: [
				fb('isBlackedOut', [
					set('background', 'color', C.warn),
					set('moon', 'enabled', false),
					set('sun', 'enabled', true),
					set('label', 'text', 'RESTORE'),
					set('label', 'color', C.mark),
				]),
			],
			steps: [
				{
					down: [
						{
							actionId: 'internal:logicIf',
							options: {},
							children: {
								condition: [{ feedbackId: 'isBlackedOut', options: {} }],
								actions: [action('clearBlack', { duration: 0.5 })],
								elseActions: [action('fadeToBlack', { duration: 1.0 })],
							},
						},
					],
					up: [],
				},
			],
			simple: {
				text: 'FTB',
				feedbacks: [simpleFb('isBlackedOut', { bgcolor: C.warn, color: C.mark, text: 'Restore' })],
			},
		}),
	}
}

// --- Cue clips --------------------------------------------------------------

const SLOT = local('slot')
/** The clip at this key's number, or '' past the end of the playlist. */
const NAME = `(${v('playlist_items')}[${SLOT} - 1] ?? '')`
/** The clip's name without its extension, to fit the key. */
const TITLE = `(lastIndexOf(${NAME}, '.') > 0 ? substr(${NAME}, 0, lastIndexOf(${NAME}, '.')) : ${NAME})`
/** This key's clip is the current one. */
const CURRENT = `(${v('item_count')} > 0 && ${v('current_item_index')} == ${SLOT} - 1)`
/** This key's clip is next. */
const IS_NEXT = `(${v('next_item_index')} == ${SLOT} - 1)`

function cuePresets() {
	return {
		cueSlot: preset({
			name: 'Cue clip',
			keywords: ['cue', 'clip', 'item', 'playlist', 'grid'],
			notes:
				'Cues the clip at this number in the current playlist. Off air it loads the clip ready on black. While a clip is on air, playing or paused, it makes this clip the next clip (blue outline) and program carries on; Take or Next then goes to it. The number is the "slot" local variable. The clip on air carries the red bar, the next clip a blue outline.',
			localVariables: [
				{
					variableType: 'simple',
					variableName: 'slot',
					startupValue: 1,
					headline: 'Clip number in the playlist',
				},
			],
			elements: [
				background(
					expr(`${CURRENT} && ${ON_AIR} ? ${hex(C.onairWash)} : ${IS_NEXT} ? ${hex(C.nextWash)} : ${hex(C.paper2)}`),
				),
				frame('nextOutline', 'Next outline', C.next, expr(`${IS_NEXT} && !${CURRENT}`)),
				tally(expr(CURRENT)),
				// The number chip, like the cue numbers in FoShow's playlist and the site's running order.
				{
					type: 'box',
					id: 'chip',
					name: 'Number chip',
					x: 11,
					y: 8,
					width: 30,
					height: 22,
					color: expr(`${CURRENT} ? ${hex(C.onairFill)} : ${hex(C.paper3)}`),
					borderWidth: 0,
				},
				text('number', 'Number', expr(`substr(concat('0', ${SLOT}), -2)`), {
					x: 11,
					y: 8,
					width: 30,
					height: 22,
					size: 80,
					mono: true,
					weight: 'normal',
					color: expr(`${CURRENT} ? ${hex(C.ink)} : ${hex(C.ink2)}`),
				}),
				text('clip', 'Clip name', expr(`${NAME} == '' ? '—' : ${TITLE}`), {
					y: 34,
					height: 58,
					size: 50,
					color: expr(`${NAME} == '' ? ${hex(C.rule2)} : ${hex(C.ink)}`),
				}),
			],
			steps: [{ down: [action('cue', { index: expr(`${SLOT} - 1`) })], up: [] }],
			simple: {
				text: `Cue\\n${SLOT}`,
				feedbacks: [
					simpleFb(
						'isCurrentClip',
						{ bgcolor: C.onairFill, color: C.ink },
						{ options: { index: expr(`${SLOT} - 1`) } },
					),
				],
			},
		}),
	}
}

// --- Audio ------------------------------------------------------------------

const MUTED = `${v('is_muted')} == 1`

/** Volume step keys and the dial share a step the operator can change on the button. */
const stepLocal = (step) => [
	{
		variableType: 'simple',
		variableName: 'step',
		startupValue: step,
		headline: 'Volume step (percentage points)',
	},
]

function volumeLevel(level, name) {
	return preset({
		name,
		keywords: ['volume', 'level', 'audio'],
		elements: [
			background(),
			// Outlined while this is the level already set.
			frame('current', 'Level is set', C.ink2, expr(`${v('master_volume')} == ${level}`), 3),
			caption('label', 'Label', 'VOLUME', 8, { height: 13 }),
			text('level', 'Level', `${level}%`, { y: 24, height: 40, size: 80, mono: true }),
			bar('target', 'Level', level, { y: 76, height: 8 }),
		],
		steps: [{ down: [action('setVolume', { volume: level })], up: [] }],
		simple: { text: `Vol\\n${level}%` },
	})
}

function volumeStep(direction) {
	const up = direction === 'up'
	return preset({
		name: up ? 'Volume up' : 'Volume down',
		keywords: ['volume', 'level', 'audio', up ? 'raise' : 'lower'],
		notes: `${up ? 'Raises' : 'Lowers'} the volume by "step" percentage points; change it in this button's local variables.`,
		localVariables: stepLocal(5),
		elements: [
			background(),
			square('icon', 'Icon', up ? icons.plus(C.ink) : icons.minus(C.ink), { x: 25, y: 6, width: 50, height: 40 }),
			text('level', 'Level', `${v('master_volume')}%`, {
				y: 50,
				height: 22,
				size: 85,
				mono: true,
				color: expr(`${MUTED} ? ${hex(C.warn)} : ${hex(C.ink2)}`),
			}),
			bar('bar', 'Volume', expr(v('master_volume')), {
				y: 80,
				height: 7,
				color: expr(`${MUTED} ? ${hex(C.rule2)} : ${hex(C.ink2)}`),
			}),
		],
		steps: [
			{
				down: [action('adjustVolume', { step: expr(up ? local('step') : `0 - ${local('step')}`) })],
				up: [],
			},
		],
		simple: { text: `Vol ${up ? '+' : '−'}\\n${v('master_volume')}%` },
	})
}

/** The dial's step for one movement: the button's step times the clicks turned. */
const DIAL_STEP = `${local('step')} * $(this:delta)`

function audioPresets() {
	return {
		volumeDial: preset({
			name: 'Volume dial',
			keywords: ['rotary', 'encoder', 'knob', 'dial', 'stream deck +', 'volume', 'level', 'mute'],
			notes:
				'Turn to change the volume, press to mute. Each click of the dial moves it by "step" percentage points, so a faster turn moves further; change the step in this button\'s local variables.',
			localVariables: stepLocal(2),
			elements: [
				background(),
				square('dial', 'Dial', [
					ring('ring', 'Volume', expr(v('master_volume')), {
						color: expr(`${MUTED} ? ${hex(C.rule2)} : ${hex(C.ink2)}`),
					}),
					text('level', 'Level', `${v('master_volume')}%`, {
						x: 20,
						y: 32,
						width: 60,
						height: 28,
						size: 88,
						mono: true,
					}),
					caption('label', 'Label', 'VOLUME', 62, { x: 26, width: 48, height: 12 }),
				]),
			],
			feedbacks: [
				fb('isMuted', [set('label', 'text', 'MUTED'), set('label', 'color', C.warn), set('level', 'color', C.muted)]),
			],
			// Turn to step the volume, press to mute. $(this:delta) is the signed number of clicks
			// in this movement (negative to the left), so the volume keeps up with a fast turn.
			steps: [
				{
					down: [action('toggleMute')],
					up: [],
					rotate_left: [action('adjustVolume', { step: expr(DIAL_STEP) })],
					rotate_right: [action('adjustVolume', { step: expr(DIAL_STEP) })],
				},
			],
			simple: {
				text: `Volume\\n${v('master_volume')}%`,
				feedbacks: [simpleFb('isMuted', { bgcolor: C.warn, color: C.mark })],
			},
		}),

		toggleMute: preset({
			name: 'Toggle Mute',
			keywords: ['mute', 'audio', 'silence'],
			elements: [
				background(),
				square(
					'icon',
					'Speaker',
					[
						...icons.speaker(expr(`${MUTED} ? ${hex(C.mark)} : ${hex(C.ink)}`)),
						{ type: 'group', id: 'waves', name: 'Sound', children: icons.waves(C.ink) },
						{ type: 'group', id: 'cross', name: 'Muted', enabled: false, children: icons.cross(C.mark) },
					],
					{ x: 20, y: 8, width: 60, height: 50 },
				),
				caption('label', 'Label', 'MUTE', 62, { color: C.ink2, height: 15 }),
				bar('level', 'Volume', expr(v('master_volume')), { y: 82, height: 6 }),
			],
			feedbacks: [
				fb('isMuted', [
					set('background', 'color', C.warn),
					set('waves', 'enabled', false),
					set('cross', 'enabled', true),
					set('label', 'text', 'MUTED'),
					set('label', 'color', C.mark),
					set('level', 'enabled', false),
				]),
			],
			steps: [{ down: [action('toggleMute')], up: [] }],
			simple: { text: 'Mute', feedbacks: [simpleFb('isMuted', { bgcolor: C.warn, color: C.mark })] },
		}),

		volumeDown: volumeStep('down'),
		volumeUp: volumeStep('up'),
		volFull: volumeLevel(100, 'Volume 100%'),
		vol75: volumeLevel(75, 'Volume 75%'),
		vol50: volumeLevel(50, 'Volume 50%'),
		vol0: volumeLevel(0, 'Volume 0% (silence)'),
	}
}

// --- Playlist ---------------------------------------------------------------

function playlistStep(direction) {
	const nextOne = direction === 'next'
	return preset({
		name: nextOne ? 'Next Playlist' : 'Previous Playlist',
		keywords: ['playlist', 'show', nextOne ? 'next' : 'previous'],
		elements: [
			background(),
			square('icon', 'Icon', icons.playlist(C.ink, nextOne ? 'right' : 'left'), { x: 20, y: 6, width: 60, height: 44 }),
			caption('label', 'Label', 'PLAYLIST', 54, { color: C.ink2, height: 14 }),
			caption('playlist', 'Current playlist', v('current_playlist_name'), 72, { height: 16, weight: 'normal' }),
		],
		steps: [{ down: [action(nextOne ? 'nextPlaylist' : 'previousPlaylist')], up: [] }],
		simple: { text: nextOne ? 'Playlist\\n▶' : '◀\\nPlaylist' },
	})
}

const LOOPS = `${v('playlist_loops')} == 1`

function playlistPresets() {
	return {
		playlistStatus: preset({
			name: 'Playlist position',
			keywords: ['playlist', 'position', 'item', 'running order'],
			elements: [
				background(),
				tally(expr(ON_AIR)),
				text('playlist', 'Playlist name', nameOrDash('current_playlist_name', 'NO PLAYLIST'), {
					y: 6,
					height: 34,
					size: 60,
				}),
				text('item', 'Item', `${v('item_number')}/${v('item_count')}`, {
					y: 44,
					height: 26,
					size: 85,
					mono: true,
					color: C.ink2,
				}),
				bar('position', 'Position', expr(v('item_number')), {
					y: 80,
					height: 7,
					max: expr(`max(1, ${v('item_count')})`),
				}),
			],
			simple: { text: `${v('current_playlist_name')}\\n${v('item_number')}/${v('item_count')}` },
		}),

		previousPlaylist: playlistStep('previous'),
		nextPlaylist: playlistStep('next'),

		playlistLoop: preset({
			name: 'Playlist Loop toggle',
			keywords: ['loop', 'repeat', 'playlist'],
			elements: [
				background(),
				// A mode, not a signal: shown inverted in ink, leaving color for the four signals.
				square('icon', 'Loop', icons.loop(expr(`${LOOPS} ? ${hex(C.mark)} : ${hex(C.ink)}`)), {
					x: 20,
					y: 8,
					width: 60,
					height: 54,
				}),
				caption('label', 'Label', 'LOOP', 68, { color: C.ink2, height: 16 }),
			],
			feedbacks: [
				fb('playlistLoops', [
					set('background', 'color', C.ink),
					set('label', 'text', 'LOOP ON'),
					set('label', 'color', C.mark),
				]),
			],
			steps: [{ down: [action('setPlaylistLoop', { mode: 'toggle' })], up: [] }],
			simple: { text: 'Loop', feedbacks: [simpleFb('playlistLoops', { bgcolor: C.ink, color: C.mark })] },
		}),
	}
}

// --- Safety -----------------------------------------------------------------

const LOCKED = `${v('is_locked')} == 1`

function lockKey({ name, keywords, notes, label, lockedLabel, extraFeedbacks = [], steps, simple }) {
	const strokes = expr(`${LOCKED} ? ${hex(C.mark)} : ${hex(C.ink)}`)
	return preset({
		name,
		keywords,
		notes,
		elements: [
			background(),
			square(
				'icon',
				'Padlock',
				[
					// Open (raised) while unlocked; the feedback swaps in the closed shackle.
					{ type: 'group', id: 'shackleOpen', name: 'Shackle (open)', children: icons.shackle(strokes, 12) },
					{
						type: 'group',
						id: 'shackleClosed',
						name: 'Shackle (closed)',
						enabled: false,
						children: icons.shackle(strokes),
					},
					...icons.lockBody(strokes),
				],
				{ x: 20, y: 8, width: 60, height: 54 },
			),
			caption('label', 'Label', label, 68, { color: C.ink2, height: 16 }),
		],
		feedbacks: [
			fb('isLocked', [
				set('background', 'color', C.warn),
				set('shackleOpen', 'enabled', false),
				set('shackleClosed', 'enabled', true),
				set('label', 'text', lockedLabel),
				set('label', 'color', C.mark),
			]),
			...extraFeedbacks,
		],
		steps,
		simple,
	})
}

const LOCK_EFFECT =
	'While locked, FoShow ignores every transport, cue, audio and DSK command, from its own keyboard and from remotes, until it is unlocked.'

function safetyPresets() {
	return {
		lockout: lockKey({
			name: 'Lockout toggle',
			keywords: ['lock', 'safe', 'protect'],
			notes: `Locks or unlocks FoShow on each press. ${LOCK_EFFECT}`,
			label: 'LOCK',
			lockedLabel: 'LOCKED',
			steps: [{ down: [action('setLockout', { mode: 'toggle' })], up: [] }],
			simple: { text: 'LOCK', feedbacks: [simpleFb('isLocked', { bgcolor: C.warn, color: C.mark })] },
		}),

		lockoutHold: lockKey({
			name: 'Lockout (tap to lock, hold to unlock)',
			keywords: ['lock', 'safe', 'protect', 'hold', 'long press'],
			notes: `A tap locks FoShow; unlocking takes a 1.5 second hold, so a stray press can't unlock a locked show. ${LOCK_EFFECT}`,
			label: 'LOCK',
			lockedLabel: 'HOLD TO UNLOCK',
			extraFeedbacks: [
				// While locked and held, say what is happening.
				{
					feedbackId: 'internal:logicOperator',
					options: { operation: 'and' },
					children: {
						default: [
							{ feedbackId: 'isLocked', options: {} },
							{ feedbackId: 'internal:buttonPushed', options: {} },
						],
					},
					styleOverrides: [set('label', 'text', 'KEEP HOLDING')],
				},
			],
			// A tap locks at once. Unlocking takes a 1.5 s hold, so a stray press can't release a locked show.
			steps: [
				{
					down: [],
					up: [action('setLockout', { mode: 'on' })],
					1500: { options: { runWhileHeld: true }, actions: [action('setLockout', { mode: 'off' })] },
				},
			],
			simple: {
				text: 'LOCK\\n(hold to unlock)',
				feedbacks: [simpleFb('isLocked', { bgcolor: C.warn, color: C.mark })],
			},
		}),
	}
}

// --- Registration -------------------------------------------------------------

module.exports = function UpdatePresets(self) {
	const presets = {
		...countdownPresets(),
		...transportPresets(),
		...cuePresets(),
		...audioPresets(),
		...playlistPresets(),
		...safetyPresets(),
	}

	const structure = [
		{
			id: 'countdown',
			name: 'Countdowns',
			description:
				'Clocks for the clip on air and the playlist. Each turns amber, then red and flashing, as time runs out; set the thresholds in the button’s local variables.',
			definitions: ['nowPlaying', 'countdownRing', 'clipTimes', 'playlistCountdown', 'nextUp'],
		},
		{
			id: 'transport',
			name: 'Transport & DSK',
			definitions: [
				'take',
				'toggle',
				'play',
				'pause',
				'stop',
				'stopHold',
				'previous',
				'next',
				'fadeToBlack',
				'clearBlack',
				'ftbToggle',
			],
		},
		{
			id: 'cue',
			name: 'Cue clips',
			description:
				'One key per clip in the current playlist: the clip on air carries the red tally, the next clip a blue outline. Change the clip number in the button’s local variables.',
			definitions: [
				{
					id: 'cueSlots',
					type: 'template',
					name: 'Cue clip',
					presetId: 'cueSlot',
					templateVariableName: 'slot',
					templateValues: Array.from({ length: 16 }, (_, i) => ({ name: `Cue clip ${i + 1}`, value: i + 1 })),
				},
			],
		},
		{
			id: 'audio',
			name: 'Audio',
			description:
				'The volume dial is made for rotary encoders such as a Stream Deck +: turn to change the volume, press to mute.',
			definitions: ['volumeDial', 'toggleMute', 'volumeDown', 'volumeUp', 'volFull', 'vol75', 'vol50', 'vol0'],
		},
		{
			id: 'playlist',
			name: 'Playlist',
			definitions: ['playlistStatus', 'previousPlaylist', 'nextPlaylist', 'playlistLoop'],
		},
		{
			id: 'safety',
			name: 'Safety',
			definitions: ['lockout', 'lockoutHold'],
		},
	]

	self.setPresetDefinitions(structure, presets)
}
