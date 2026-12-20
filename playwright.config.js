import { defineConfig } from "@playwright/test";
export default defineConfig({
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4188",
    channel: "chrome",
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        "--mute-audio",
      ],
    },
  },
  webServer: [
    {
      command: "npm run dev -- --host 127.0.0.1 --port 4190 --strictPort",
      url: "http://127.0.0.1:4190",
    },
    {
      command:
        "npm run build && npm run preview -- --host 127.0.0.1 --port 4188 --strictPort",
      url: "http://127.0.0.1:4188",
    },
  ],
});
