// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0: the password moved to the secrets store, and the default text colours were text
	(_context, { config, secrets, feedbacks }) => {
		const result = { updatedConfig: null, updatedSecrets: null, updatedActions: [], updatedFeedbacks: [] }
		if (config?.passwd !== undefined) {
			result.updatedSecrets = { ...secrets, passwd: secrets?.passwd || config.passwd }
			delete config.passwd
			result.updatedConfig = config
		}
		for (const feedback of feedbacks) {
			const colours = Object.values(feedback.options).filter(
				(option) => option && !option.isExpression && typeof option.value === 'string' && /^\d+$/.test(option.value),
			)
			if (!colours.length) continue
			for (const option of colours) option.value = Number(option.value)
			result.updatedFeedbacks.push(feedback)
		}
		return result
	},
]
