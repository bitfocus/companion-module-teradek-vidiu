export function getConfigFields() {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'Address of the VidiU',
			width: 6,
			default: '192.168.32.2',
			minLength: 1,
		},
		{
			type: 'secret-text',
			id: 'passwd',
			label: 'Password',
			description: 'Leave this empty if the VidiU has no password',
			width: 6,
			default: '',
		},
		{
			type: 'dropdown',
			id: 'is_vidiugo',
			label: 'Reduced status for VidiU Go',
			description: 'Experimental',
			width: 6,
			default: 'no',
			choices: [
				{ id: 'no', label: 'No' },
				{ id: 'yes', label: 'Yes' },
			],
		},
	]
}
