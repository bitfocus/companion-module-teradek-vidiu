export function getActions(instance) {
	const action = (name, run) => ({ name, options: [], callback: () => instance.device && run(instance.device) })
	return {
		start_broadcasting: action('Start Broadcasting', (device) => device.setBroadcasting(true)),
		stop_broadcasting: action('Stop Broadcasting', (device) => device.setBroadcasting(false)),
		toggle_broadcasting: action('Toggle Broadcasting', (device) => device.setBroadcasting(!device.isLive)),
		start_recording: action('Start Recording', (device) => device.setRecording(true)),
		stop_recording: action('Stop Recording', (device) => device.setRecording(false)),
		toggle_recording: action('Toggle Recording', (device) => device.setRecording(!device.isRecording)),
	}
}
