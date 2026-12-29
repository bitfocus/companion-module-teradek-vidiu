import { combineRgb } from '@companion-module/base'

const WHITE = combineRgb(255, 255, 255)
const GREEN = combineRgb(51, 102, 0)
const ORANGE = combineRgb(255, 153, 0)
const RED = combineRgb(255, 0, 0)

export function getFeedbacks(instance) {
	/**
	 * @param {Record<string, [string, number]>} states label and default background colour of each state
	 * @param {(device: import('./vidiu.js').VidiU) => string | undefined} getState
	 */
	const feedback = (name, description, states, getState) => ({
		type: 'advanced',
		name,
		description,
		affectedProperties: ['color', 'bgcolor'],
		options: Object.entries(states).flatMap(([id, [label, colour]]) => [
			{ type: 'colorpicker', id: `fg_${id}`, label: `Foreground color for ${label} state`, default: WHITE },
			{ type: 'colorpicker', id: `bg_${id}`, label: `Background color for ${label} state`, default: colour },
		]),
		callback: ({ options }) => {
			const state = instance.device?.status && getState(instance.device)
			return state in states ? { color: options[`fg_${state}`], bgcolor: options[`bg_${state}`] } : {}
		},
	})
	return {
		live_state: feedback(
			'Color for encoder live state',
			'Set Button colors for encoder live state',
			{ ready: ['Ready', GREEN], starting: ['Starting', ORANGE], stopping: ['Stopping', ORANGE], live: ['Live', RED] },
			(device) => device.status['Broadcast-State']?.toLowerCase(),
		),
		record_state: feedback(
			'Color for encoder recording state',
			'Set Button colors for encoder recording state',
			{ ready: ['Ready', GREEN], recording: ['Recording', RED] },
			(device) => ({ 0: 'ready', 1: 'recording' })[device.recordState],
		),
		broadcast_error: feedback(
			'Color for broadcast error',
			'Set Button colors for encoder last broadcast error',
			{ ok: ['OK', GREEN], error: ['Error', RED] },
			(device) => (device.status['Broadcast-Error'] === 'none' ? 'ok' : 'error'),
		),
	}
}
