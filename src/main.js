import { InstanceBase } from '@companion-module/base'
import { getActions } from './actions.js'
import { getConfigFields } from './config.js'
import { getFeedbacks } from './feedbacks.js'
import { UpgradeScripts } from './upgrades.js'
import { VARIABLES } from './variables.js'
import { VidiU } from './vidiu.js'

export { UpgradeScripts }

export default class VidiUInstance extends InstanceBase {
	/** @type {VidiU | undefined} */
	device

	async init(config, _isFirstInit, secrets) {
		this.setActionDefinitions(getActions(this))
		this.setFeedbackDefinitions(getFeedbacks(this))
		this.setVariableDefinitions(VARIABLES)
		await this.configUpdated(config, secrets)
	}

	async configUpdated(config, secrets) {
		await this.destroy()
		this.device = new VidiU(
			{ host: config.host, password: secrets?.passwd, isGo: config.is_vidiugo === 'yes' },
			{
				onStatus: (status, message) => this.updateStatus(status, message),
				onLog: (level, message) => this.log(level, message),
				onValues: (values) => this.#showValues(values),
			},
		)
		this.checkAllFeedbacks()
		void this.device.connect()
	}

	async destroy() {
		this.device?.destroy()
		this.device = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}

	#showValues(values) {
		this.setVariableValues(values)
		if ('broadcast_state' in values) this.checkFeedbacks('live_state', 'record_state', 'broadcast_error')
	}
}
