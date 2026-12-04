/**
 * Drawing kit for the preset pack.
 *
 * Every preset is offered as `alternatives`: a layered button drawn from
 * Companion 5 graphics elements first, then a plain text button for hosts that
 * can only draw those.
 *
 * The look follows foshow.app: control-room charcoal, controls in neutral ink,
 * and color only as a signal, each with one meaning — on air red, ready green,
 * warning amber, next blue. Times and counts are set in the mono face, the way
 * the site sets figures. Corners stay square.
 *
 * Coordinates are percentages of the parent (the button, or a group), so the
 * designs also fit the wide LCD keys above a Stream Deck +'s dials. Icons sit in
 * groups with square coordinates so they keep their shape there.
 *
 * Variable references use the connection's default label, `FoShow`; Companion
 * relabels them if the connection is renamed.
 */

/** Palette, from site/tokens.css (oklch converted to sRGB). */
const C = {
	paper: 0x1a1a1d,
	paper2: 0x242427,
	paper3: 0x2f2f33,
	ink: 0xf3f3f6,
	ink2: 0xcacace,
	muted: 0xa4a4a9,
	rule: 0x3b3b3f,
	rule2: 0x57575c,
	mark: 0x0d0d0f,
	onair: 0xf54842,
	onairFill: 0xcc2827,
	onairWash: 0x4b1e1a,
	ready: 0x4ecf6b,
	warn: 0xffa332,
	next: 0x6baffa,
	nextWash: 0x1b314e,
	accent: 0x1170e0,
	/** Companion's transparent: the top byte is transparency, not opacity. */
	clear: 0xff000000,
}

/** A color as an expression literal. */
const hex = (n) => `0x${n.toString(16).padStart(6, '0')}`

/** An expression-valued property. */
const expr = (value) => ({ isExpression: true, value })

/** A FoShow variable reference. */
const v = (name) => `$(FoShow:${name})`

/** A local variable reference. */
const local = (name) => `$(local:${name})`

const PLAYING = `${v('is_playing')} == 1`
/** A clip is on program, playing or paused on a frame. */
const ON_AIR = `${v('is_on_air')} == 1`

// --- Elements ---------------------------------------------------------------

function background(color = C.paper2) {
	return {
		type: 'box',
		id: 'background',
		name: 'Background',
		x: 0,
		y: 0,
		width: 100,
		height: 100,
		color,
		borderWidth: 0,
	}
}

/** The on-air tally: a bar down the left edge, as FoShow marks the clip on air in its playlist. */
function tally(enabled, color = C.onair) {
	return {
		type: 'box',
		id: 'tally',
		name: 'Tally',
		x: 0,
		y: 0,
		width: 5,
		height: 100,
		color,
		borderWidth: 0,
		enabled,
	}
}

/** A frame inside the button's edge, used for the next-up cue and the volume level that is already set. */
function frame(id, name, color, enabled, width = 4) {
	return {
		type: 'box',
		id,
		name,
		x: 0,
		y: 0,
		width: 100,
		height: 100,
		color: C.clear,
		borderWidth: width,
		borderColor: color,
		borderPosition: 'inside',
		enabled,
	}
}

/**
 * A text element.
 * @param {string} id
 * @param {string} name
 * @param {*} value
 * @param {object} o  position and style
 */
function text(id, name, value, o = {}) {
	const el = {
		type: 'text',
		id,
		name,
		x: o.x ?? 8,
		y: o.y ?? 0,
		width: o.width ?? 84,
		height: o.height ?? 100,
		text: value,
		fontsize: o.size ?? 85,
		fontsizeAllowShrink: true,
		font: o.mono ? 'companion-mono' : 'companion-sans',
		weight: o.weight ?? 'bold',
		color: o.color ?? C.ink,
		outlineColor: C.clear,
		halign: o.halign ?? 'center',
		valign: o.valign ?? 'center',
	}
	if (o.enabled !== undefined) el.enabled = o.enabled
	return el
}

/** A small caption, set in muted ink like the site's labels. */
function caption(id, name, value, y, o = {}) {
	return text(id, name, value, { y, height: 14, size: 85, color: C.muted, ...o })
}

/** A horizontal progress or level bar. */
function bar(id, name, value, o = {}) {
	return {
		type: 'gauge',
		id,
		name,
		x: o.x ?? 10,
		y: o.y ?? 82,
		width: o.width ?? 80,
		height: o.height ?? 7,
		orientation: 'horizontal',
		value,
		min: 0,
		max: o.max ?? 100,
		fillEnabled: true,
		fillWidth: 100,
		trackWidth: 100,
		trackStyle: 'dimmed',
		trackAmount: 30,
		stops: [{ value: 0, color: o.color ?? C.ink2, gradient: false }],
		markerEnabled: o.marker ?? false,
		markerColor: C.ink,
		markerWidth: 12,
		...(o.enabled !== undefined && { enabled: o.enabled }),
	}
}

/** A ring gauge with a gap at the bottom, for dials. */
function ring(id, name, value, o = {}) {
	return {
		type: 'gauge',
		id,
		name,
		x: 7,
		y: 7,
		width: 86,
		height: 86,
		orientation: 'ring',
		startAngle: 220,
		endAngle: 140,
		ringWidth: 11,
		roundedEnds: false,
		value,
		min: 0,
		max: o.max ?? 100,
		fillEnabled: true,
		fillWidth: 100,
		trackWidth: 100,
		trackStyle: 'dimmed',
		trackAmount: 25,
		stops: [{ value: 0, color: o.color ?? C.ink2, gradient: false }],
		markerEnabled: false,
	}
}

/** A group whose children draw in a centered square, so icons keep their shape on wide keys. */
function square(id, name, children, o = {}) {
	return {
		type: 'group',
		id,
		name,
		x: o.x ?? 0,
		y: o.y ?? 0,
		width: o.width ?? 100,
		height: o.height ?? 100,
		squareCoords: true,
		children,
		...(o.enabled !== undefined && { enabled: o.enabled }),
	}
}

// --- Icon strokes (in a square group's coordinates) --------------------------

function line(fromX, fromY, toX, toY, color, width = 8) {
	return { type: 'line', fromX, fromY, toX, toY, borderWidth: width, borderColor: color, borderPosition: 'center' }
}

function block(x, y, width, height, color) {
	return { type: 'box', x, y, width, height, color, borderWidth: 0 }
}

/**
 * A solid triangle, filled with vertical strokes (the element set has no polygon).
 * `point` is the direction of the apex.
 */
function triangle(x, y, width, height, color, point = 'right') {
	const strokes = 20
	const out = []
	for (let i = 0; i < strokes; i++) {
		const f = i / strokes
		const px = point === 'right' ? x + width * f : x + width * (1 - f)
		const inset = (height * f) / 2
		out.push(line(px, y + inset, px, y + height - inset, color, width / strokes + 0.4))
	}
	return out
}

const icons = {
	play: (color) => triangle(30, 18, 50, 64, color),
	pause: (color) => [block(26, 18, 17, 64, color), block(57, 18, 17, 64, color)],
	stop: (color) => [block(22, 22, 56, 56, color)],
	next: (color) => [
		...triangle(12, 22, 32, 56, color),
		...triangle(44, 22, 32, 56, color),
		block(76, 22, 10, 56, color),
	],
	previous: (color) => [
		block(14, 22, 10, 56, color),
		...triangle(24, 22, 32, 56, color, 'left'),
		...triangle(56, 22, 32, 56, color, 'left'),
	],
	/** A crescent, as on FoShow's own fade-to-black control: a disc with a disc of the background over it. */
	moon: (color, cutout) => [
		{ type: 'circle', x: 18, y: 18, width: 64, height: 64, color, borderWidth: 0 },
		{ type: 'circle', x: 38, y: 6, width: 58, height: 58, color: cutout, borderWidth: 0 },
	],
	sun: (color) => {
		const rays = []
		for (let i = 0; i < 8; i++) {
			const a = (i * Math.PI) / 4
			const r = (n) => Math.round(n * 100) / 100
			rays.push(
				line(
					r(50 + 30 * Math.sin(a)),
					r(50 - 30 * Math.cos(a)),
					r(50 + 42 * Math.sin(a)),
					r(50 - 42 * Math.cos(a)),
					color,
					7,
				),
			)
		}
		return [{ type: 'circle', x: 31, y: 31, width: 38, height: 38, color, borderWidth: 0 }, ...rays]
	},
	/** A speaker; `waves` and `cross` are separate groups so a feedback can swap them. */
	speaker: (color) => [block(10, 38, 14, 24, color), ...triangle(10, 18, 34, 64, color, 'left')],
	waves: (color) => [line(56, 40, 56, 60, color, 7), line(70, 30, 70, 70, color, 7), line(84, 20, 84, 80, color, 7)],
	cross: (color) => [line(56, 34, 86, 66, color, 8), line(56, 66, 86, 34, color, 8)],
	plus: (color) => [block(18, 44, 64, 12, color), block(44, 18, 12, 64, color)],
	minus: (color) => [block(18, 44, 64, 12, color)],
	/** A list with an arrow: the playlist step icons. */
	playlist: (color, point = 'right') => {
		const listX = point === 'right' ? 10 : 42
		const arrowX = point === 'right' ? 66 : 10
		return [
			block(listX, 24, 48, 9, color),
			block(listX, 46, 48, 9, color),
			block(listX, 68, 48, 9, color),
			...triangle(arrowX, 30, 24, 40, color, point),
		]
	},
	/** A squared loop with an arrowhead on its top run. */
	loop: (color) => [
		{
			type: 'box',
			x: 12,
			y: 26,
			width: 76,
			height: 50,
			color: C.clear,
			borderWidth: 8,
			borderColor: color,
			borderPosition: 'inside',
		},
		...triangle(48, 14, 22, 30, color),
	],
	/** A padlock body; the shackle is drawn separately, open or closed. */
	lockBody: (color) => [block(20, 46, 60, 42, color)],
	/** `lift` raises it out of the body, for the unlocked look. */
	shackle: (color, lift = 0) => [
		line(32, 50 - lift, 32, 14 - lift, color, 8),
		line(68, 50 - lift, 68, 14 - lift, color, 8),
		line(28, 14 - lift, 72, 14 - lift, color, 8),
	],
}

// --- Presets ----------------------------------------------------------------

/** A feedback style override with a fixed value. */
function set(elementId, elementProperty, value) {
	return { elementId, elementProperty, override: value }
}

/**
 * Build a preset with a layered variant and a simple fallback.
 *
 * @param {object} p
 * @param {string} p.name
 * @param {string[]} [p.keywords]
 * @param {object[]} p.elements           layered elements, bottom first
 * @param {object[]} [p.feedbacks]        layered feedbacks (with styleOverrides)
 * @param {object[]} [p.localVariables]
 * @param {object[]} [p.steps]
 * @param {string} [p.notes]            copied into the button's Notes: how to use it and what to change
 * @param {object} p.simple               { text, bgcolor?, color?, feedbacks? }
 */
function preset({ name, keywords, notes, elements, feedbacks = [], localVariables, steps, simple }) {
	const buttonSteps = steps ?? [{ down: [], up: [] }]
	const common = {
		name,
		...(keywords && { keywords }),
		...(notes && { notes }),
		...(localVariables && { localVariables }),
	}
	return {
		type: 'alternatives',
		variants: [
			{
				type: 'layered',
				...common,
				canvas: { decoration: 'none' },
				options: {},
				elements,
				feedbacks,
				steps: buttonSteps,
			},
			{
				type: 'simple',
				...common,
				style: {
					text: simple.text,
					size: 'auto',
					color: simple.color ?? C.ink,
					bgcolor: simple.bgcolor ?? C.paper2,
					show_topbar: false,
				},
				steps: buttonSteps,
				feedbacks: simple.feedbacks ?? [],
			},
		],
	}
}

module.exports = {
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
}
