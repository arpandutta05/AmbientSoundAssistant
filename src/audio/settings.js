export const defaults = {
  gain: 80,
  muted: false,
  input: "",
  volume: 20,
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};
export const supported =
  navigator.mediaDevices?.getSupportedConstraints?.() || {};
export const switches = [
  "echoCancellation",
  "noiseSuppression",
  "autoGainControl",
];
export function constraints(s, rate) {
  const options = { channelCount: 1, latency: 0, sampleRate: { ideal: rate } };
  if (s.input) options.deviceId = { exact: s.input };
  for (const key of switches) options[key] = s[key];
  return Object.fromEntries(
    Object.entries(options).filter(([key]) => supported[key]),
  );
}
// 80% is unity. Cap the microphone boost at 1.25x.
export const level = (s) => (s.muted ? 0 : ((s.gain / 80) * s.volume) / 100);
