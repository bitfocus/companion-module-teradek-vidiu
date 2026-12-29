import { InstanceStatus } from '@companion-module/base'

const TIMEOUT = 5000
const RETRY = 10_000
const POLLING = 500
const POLLING_GO = 1000

export class VidiU {
	/** @type {Record<string, string> | undefined} the last answer to the status command */
	status

	#base
	#password
	#isGo
	#events
	#session
	#polls = 0
	#timer
	#abort = new AbortController()

	/**
	 * @param {{ host: string, password?: string, isGo: boolean }} options
	 * @param {{ onStatus: Function, onLog: Function, onValues: Function }} events
	 */
	constructor({ host, password, isGo }, events) {
		this.#events = events
		this.#password = password
		this.#isGo = isGo
		if (!host) {
			events.onStatus(InstanceStatus.BadConfig, 'Enter the address of the VidiU')
			return
		}
		this.#base = `http://${host.includes(':') ? `[${host}]` : host}/cgi-bin/`
		events.onStatus(InstanceStatus.Connecting)
	}

	get isLive() {
		return this.status?.['Broadcast-State'] === 'Live'
	}

	/** '1' while recording, '0' otherwise */
	get recordState() {
		return this.status?.['Record-Status']?.split(':')[0]
	}

	get isRecording() {
		return this.recordState === '1'
	}

	destroy() {
		clearTimeout(this.#timer)
		this.#abort.abort()
	}

	/** Logs in, reads the status, and keeps doing so */
	async connect() {
		if (!this.#base) return
		try {
			await this.#login()
			this.#polls = 0
			this.#events.onValues(readProduct(await this.#getJson('json.cgi?command=geti&q=System.Info.Product')))
			await this.#poll()
		} catch (err) {
			this.#failed(err)
		}
	}

	setBroadcasting(on) {
		return this.#command(`system.cgi?command=broadcast&action=${on ? 'start' : 'stop'}`)
	}

	setRecording(on) {
		return this.#command(`system.cgi?command=recording&action=${on ? 'start' : 'stop'}`)
	}

	async #command(path) {
		if (!this.#session) {
			this.#events.onLog('warn', 'Not logged in to the VidiU, so the command was not sent')
			return
		}
		try {
			const { result } = await this.#getJson(path)
			if (result !== 'success') this.#events.onLog('warn', `The VidiU refused the command: ${result}`)
		} catch (err) {
			if (!this.#abort.signal.aborted) this.#events.onLog('warn', `Command failed: ${describe(err)}`)
		}
	}

	async #login() {
		// The VidiU expects this password when none was set
		const passwd = this.#password || 'admin'
		const response = await this.#fetch('api.cgi', {
			method: 'POST',
			body: new URLSearchParams({ command: 'login', user: 'admin', passwd }),
		})
		if ((await response.text()) === '##Invalid password#') throw new LoginError('The password is wrong')
		const cookie = response.headers.getSetCookie().find((cookie) => cookie.startsWith('serenity-session='))
		if (!cookie) throw new Error('The VidiU did not start a session')
		this.#session = cookie.split(';')[0]
	}

	async #poll() {
		const { result, status } = await this.#getJson('system.cgi?command=status')
		if (result !== 'success' || !status) throw new Error('The VidiU did not report its status')
		this.status = status
		this.#events.onValues(readStatus(status))
		if (!this.#isGo) {
			this.#events.onValues(readCodec(await this.#getJson('json.cgi?command=geti&q=Codec.Status')))
			if (this.#polls++ % 2 === 0)
				this.#events.onValues(readTemperature(await this.#getJson('json.cgi?command=geti&q=System.Info.CPU.Temp')))
		}
		if (this.#abort.signal.aborted) return
		this.#events.onStatus(InstanceStatus.Ok)
		this.#timer = setTimeout(() => this.#poll().catch((err) => this.#failed(err)), this.#isGo ? POLLING_GO : POLLING)
	}

	async #getJson(path) {
		const response = await this.#fetch(path, {
			headers: { Cookie: `fw_ver=3.0.8; passwordChanged=true; ${this.#session}` },
		})
		const text = await response.text()
		if (text === '##Access denied#') throw new Error('The session ended')
		return JSON.parse(text)
	}

	async #fetch(path, init) {
		const response = await fetch(this.#base + path, {
			...init,
			signal: AbortSignal.any([this.#abort.signal, AbortSignal.timeout(TIMEOUT)]),
		})
		if (!response.ok) throw new Error(`HTTP ${response.status}`)
		return response
	}

	#failed(err) {
		if (this.#abort.signal.aborted) return
		const reason = describe(err)
		const wrongPassword = err instanceof LoginError
		this.#session = undefined
		this.#events.onStatus(
			wrongPassword ? InstanceStatus.AuthenticationFailure : InstanceStatus.ConnectionFailure,
			reason,
		)
		this.#events.onLog('warn', reason)
		if (!wrongPassword) this.#timer = setTimeout(() => this.connect(), RETRY)
	}
}

class LoginError extends Error {}

const readProduct = ({ System }) => ({
	vidiu_type: System?.Info?.Product?.productname,
	vidiu_serial: System?.Info?.Product?.serialnumber,
	vidiu_firmversion: System?.Info?.Product?.productversion,
})

const readTemperature = ({ System }) => ({
	cpu_temp_f: System?.Info?.CPU?.Temp?.f,
	cpu_temp_c: System?.Info?.CPU?.Temp?.c,
})

/** The stream is JSON inside a JSON string */
function readCodec({ Codec }) {
	const stream = Codec?.Status?.stream1
	return stream ? { stream1_bitrate: JSON.parse(stream).encoder?.current_bitrate } : {}
}

function readStatus(status) {
	const power = status['System-Power']?.split(':') ?? []
	const video = status['Video-Input']?.split(':') ?? []
	return {
		power_source: power[0],
		battery_percentage: power[1],
		battery_charging: power[3],
		video_input: video[0],
		video_state: video[1],
		network_uplink: status['Network-Uplink'],
		broadcast_state: status['Broadcast-State'],
		codec_state: status['Codec-State'],
		broadcast_error: status['Broadcast-Error'],
	}
}

function describe(err) {
	if (err.name === 'TimeoutError') return 'The VidiU does not answer'
	if (err.cause?.code === 'ECONNREFUSED') return 'Connection refused. Is this the right address?'
	if (err instanceof SyntaxError) return 'The answer is not from a VidiU'
	return err.cause?.message || err.message
}
