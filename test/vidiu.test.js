import assert from 'node:assert/strict'
import { test } from 'node:test'
import { UpgradeScripts } from '../src/upgrades.js'
import { VidiU } from '../src/vidiu.js'

const STATUS = {
	'System-Power': 'Battery:80:x:Charging',
	'Video-Input': 'HDMI:1080p',
	'Broadcast-State': 'Live',
	'Broadcast-Error': 'none',
	'Record-Status': '1:0',
}

function create(t, reply, options) {
	t.mock.timers.enable({ apis: ['setTimeout'] })
	const requests = []
	t.mock.method(globalThis, 'fetch', async (url, init) => {
		const request = {
			path: url.replace('http://10.0.0.1/cgi-bin/', ''),
			body: init.body && String(init.body),
			cookie: init.headers?.Cookie,
		}
		requests.push(request)
		return reply(request)
	})
	const seen = { statuses: [], values: {}, requests }
	const device = new VidiU(
		{ host: '10.0.0.1', isGo: false, ...options },
		{
			onStatus: (status) => seen.statuses.push(status),
			onLog: () => {},
			onValues: (values) => Object.assign(seen.values, values),
		},
	)
	t.after(() => device.destroy())
	return { device, seen }
}

const login = (session) => new Response('ok', { headers: { 'set-cookie': `serenity-session=${session}; path=/` } })

test('logs in, reads the status, and logs in again when the session ends', async (t) => {
	let logins = 0
	let ended = false
	const { device, seen } = create(t, ({ path }) => {
		if (path === 'api.cgi') return login(++logins)
		if (ended) return new Response('##Access denied#')
		if (path.includes('q=Codec'))
			return Response.json({ Codec: { Status: { stream1: '{"encoder":{"current_bitrate":2500}}' } } })
		if (path.includes('q=System.Info.CPU'))
			return Response.json({ System: { Info: { CPU: { Temp: { f: 104, c: 40 } } } } })
		if (path.includes('q=System')) return Response.json({ System: { Info: { Product: { productname: 'VidiU' } } } })
		return Response.json({ result: 'success', status: STATUS })
	})
	await device.connect()
	assert.equal(seen.statuses.at(-1), 'ok')
	assert.equal(seen.requests[0].body, 'command=login&user=admin&passwd=admin')
	assert.match(seen.requests[1].cookie, /serenity-session=1$/)
	assert.equal(seen.values.battery_percentage, '80')
	assert.equal(seen.values.stream1_bitrate, 2500)
	assert.equal(seen.values.cpu_temp_c, 40)
	assert.deepEqual([device.isLive, device.isRecording], [true, true])

	ended = true
	t.mock.timers.tick(500)
	await new Promise(setImmediate)
	assert.equal(seen.statuses.at(-1), 'connection_failure')
	ended = false
	t.mock.timers.tick(10_000)
	await new Promise(setImmediate)
	assert.equal(logins, 2)
	assert.equal(seen.statuses.at(-1), 'ok')
})

test('does not keep trying a wrong password', async (t) => {
	const { device, seen } = create(t, () => new Response('##Invalid password#'), { password: 'wrong' })
	await device.connect()
	t.mock.timers.tick(60_000)
	await device.setRecording(true)
	assert.equal(seen.statuses.at(-1), 'authentication_failure')
	assert.equal(seen.requests.length, 1)
})

test('converts the password and the colours', () => {
	const result = UpgradeScripts[0](
		{ currentConfig: {} },
		{
			config: { host: '10.0.0.1', passwd: 'secret' },
			secrets: null,
			actions: [],
			feedbacks: [{ feedbackId: 'live_state', options: { fg_live: { isExpression: false, value: '16777215' } } }],
		},
	)
	assert.deepEqual(result.updatedConfig, { host: '10.0.0.1' })
	assert.deepEqual(result.updatedSecrets, { passwd: 'secret' })
	assert.equal(result.updatedFeedbacks[0].options.fg_live.value, 16777215)
})
