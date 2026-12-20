# Ambient Sound Assistant

Local headphone monitoring with microphone gain, output volume and three optional browser effects. Audio stays on the device. Only the theme preference and static application assets persist.

## Start

Use Node 22.14+ and npm. Run `npm install` and `npm run dev`, then open the localhost address. Microphone access requires a secure context such as localhost or HTTPS.

Connect headphones and start at low device volume. Press Start Listening and allow access. Microphone gain starts at 80% (unity) and reaches 1.25× at 100%. Output starts at 20%. Mute or zero on either slider silences monitoring while keeping the microphone active. Stop Listening disconnects the graph, releases tracks and closes the audio context.

## Navigation

Home (#home) contains the listening controls. About (#about) explains privacy and displays available audio diagnostics during monitoring. User Guide (#guide) covers setup and safe listening. Developer (#developer) links to Arpan Dutta’s portfolio. Moving between sections keeps the current session running with Stop Listening available. Reloading the page ends the session.

## Latency

Audio settings lets you select a microphone after permission is granted. Changing input stops capture. Try the built-in microphone when using Bluetooth headphones. Browser latency estimates exclude parts of the audio path.

The app requests a 1 ms playback buffer hint with interactive fallback, mono input, the context sample rate and the shortest available capture latency. Browser echo cancellation, noise suppression and automatic gain start off. They can add delay, alter speech or be ignored by the device. Try wired headphones with all three off first. Bluetooth profiles and hardware buffering can dominate the delay.

The Web Audio path combines both sliders in one smoothed gain and a memoryless soft limiter. The limiter bounds digital samples and cannot guarantee safe headphone loudness. Use Stop Listening immediately for feedback. Device changes stop capture when reported. This assistive tool is not a medical device.

## Development

React and Vite mount the dashboard in src/App.jsx. src/audio/settings.js defines capture constraints and gain. src/audio/Engine.js manages one stream and graph. Run `npm run lint`, `npm run test` (installed Chrome, localhost ports 4188 and 4190), and `npm run build`. See MANUAL_TESTS.md for hardware checks.

For Vercel, Netlify or GitHub Pages, deploy the contents of dist over HTTPS after building. Use `npm run preview` for a local production check. The service worker caches only built files. Close all app tabs and reopen online to pick up a pending update.
