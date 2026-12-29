# Teradek VidiU

Starts and stops broadcasting and recording on a Teradek VidiU, over its web interface (port 80).

## Configuration

- **Address**: the IP address or hostname of the VidiU.
- **Password**: the password of the web interface. Leave it empty if none was set.
- **Reduced status for VidiU Go**: experimental. The status is read less often, and the temperature and bitrate are not read. Leave this off for the original VidiU.

## Actions

- **Start Broadcasting**, **Stop Broadcasting** and **Toggle Broadcasting**
- **Start Recording**, **Stop Recording** and **Toggle Recording**

## Feedbacks

- **Color for encoder live state**: separate colours for ready, starting, stopping and live
- **Color for encoder recording state**: separate colours for ready and recording
- **Color for broadcast error**: separate colours for no error and an error

## Variables

- `vidiu_type`, `vidiu_serial` and `vidiu_firmversion`
- `broadcast_state`, `codec_state` and `broadcast_error` (the last error)
- `power_source`, `battery_percentage` and `battery_charging`
- `video_input`, `video_state` and `network_uplink`
- `cpu_temp_c`, `cpu_temp_f` and `stream1_bitrate`
