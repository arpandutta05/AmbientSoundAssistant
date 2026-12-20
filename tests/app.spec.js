import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const btn = (p, name) => p.getByRole("button", { name });
test.beforeEach(async ({ page: p }) => {
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) p.errors.push(m.text());
  });
  await p.goto("/");
});
test.afterEach(({ page }) => expect(page.errors).toEqual([]));
test("compact layout and accessible controls", async ({ page: p }) => {
  await expect(p.getByRole("slider")).toHaveCount(2);
  await p.getByText("Audio settings").click();
  await expect(p.getByRole("switch")).toHaveCount(3);
  await p.getByText("Audio settings").click();
  for (const width of [320, 360, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: 850 });
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
      width,
    );
    if (width === 375 || width === 1024)
      await p.screenshot({
        path: "test-results/" + width + ".png",
        fullPage: true,
      });
  }
  for (const mode of ["Light", "Dark"]) {
    await btn(p, mode + " mode").click();
    await p.reload();
    await expect(p.locator("html")).toHaveAttribute(
      "data-theme",
      mode.toLowerCase(),
    );
    const { violations } = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  }
  await p.getByLabel("Microphone Gain").press("ArrowRight");
  await expect(p.getByLabel("Microphone Gain")).toHaveValue("81");
});
test("capture, raw defaults, live switches, cleanup and device loss", async ({
  page: p,
}) => {
  await p.evaluate(() => {
    window.tracks = [];
    const m = navigator.mediaDevices,
      get = m.getUserMedia.bind(m);
    m.getUserMedia = async (r) => {
      window.request = r.audio;
      const stream = await get(r);
      window.tracks.push(...stream.getTracks());
      return stream;
    };
  });
  await p.getByText("Audio settings").click();
  for (let i = 0; i < 3; i++) {
    await btn(p, "Start Listening").click();
    await expect(btn(p, "Stop Listening")).toBeVisible();
    if (i === 0)
      expect(await p.evaluate(() => window.request)).toMatchObject({
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
      });
    await btn(p, "Mute").click();
    await expect(p.getByRole("status")).toContainText("Muted");
    await btn(p, "Unmute").click();
    await p.getByLabel("Noise Suppression").click();
    await p.getByLabel("Output Volume").press("Home");
    await expect(p.getByRole("status")).toContainText("Muted");
    if (i === 2)
      await p.evaluate(() =>
        navigator.mediaDevices.dispatchEvent(new Event("devicechange")),
      );
    else await btn(p, "Stop Listening").click();
    await expect(btn(p, "Start Listening")).toBeVisible();
    expect(
      await p.evaluate(() => window.tracks.map((t) => t.readyState)),
    ).toEqual(Array(i + 1).fill("ended"));
  }
});
test("denied and unsupported", async ({ page: p }) => {
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("", "NotAllowedError"));
  });
  await btn(p, "Start Listening").click();
  await expect(p.getByRole("alert")).toContainText("Allow microphone");
  await p.evaluate(() => {
    navigator.mediaDevices.getUserMedia = null;
  });
  await btn(p, "Start Listening").click();
  await expect(p.getByRole("alert")).toContainText("microphone support");
});
test("cancel pending permission", async ({ page: p }) => {
  await p.evaluate(() => {
    const m = navigator.mediaDevices,
      get = m.getUserMedia.bind(m);
    m.getUserMedia = async (r) => {
      const stream = await get(r);
      window.track = stream.getAudioTracks()[0];
      await new Promise((resolve) => (window.release = resolve));
      return stream;
    };
  });
  await btn(p, "Start Listening").click();
  await p.waitForFunction(() => window.release);
  await btn(p, "Cancel").click();
  await p.evaluate(() => window.release());
  await expect(btn(p, "Start Listening")).toBeEnabled();
  expect(await p.evaluate(() => window.track.readyState)).toBe("ended");
});
test("offline gain, silence, sample ceiling and no added graph delay", async ({
  page: p,
}) => {
  await p.goto("http://127.0.0.1:4190/");
  const values = await p.evaluate(async () => {
    const { connect } = await import("/src/audio/Engine.js");
    async function render(gain, volume) {
      const c = new OfflineAudioContext(1, 4800, 48000),
        src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 4800, 48000);
      src.buffer.getChannelData(0)[4000] = 1;
      const graph = connect(c, src);
      graph.update({ gain, volume });
      src.start();
      const samples = (await c.startRendering()).getChannelData(0);
      graph.dispose();
      return samples[4000];
    }
    return Promise.all([
      render(80, 20),
      render(40, 20),
      render(80, 0),
      render(100, 100),
    ]);
  });
  expect(values[0]).toBeCloseTo(0.2, 3);
  expect(values[1]).toBeCloseTo(0.1, 3);
  expect(values[2]).toBe(0);
  expect(values[3]).toBeLessThan(0.86);
});
test("offline shell", async ({ page: p }) => {
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.context().setOffline(true);
  await p.reload();
  await expect(btn(p, "Start Listening")).toBeVisible();
});
test("navigation, guide, developer and monitoring across sections", async ({
  page: p,
}) => {
  const go = (name) => p.getByRole("link", { name, exact: true }).click();
  await p.setViewportSize({ width: 320, height: 720 });
  await go("User Guide");
  await expect(p.getByRole("listitem")).toHaveCount(6);
  await expect(p.getByRole("slider")).toHaveCount(0);
  await go("Developer");
  await expect(p.locator('a[href*="github.com"]')).toHaveCount(0);
  await expect(p.locator("footer")).toContainText("Arpan Dutta");
  await p.reload();
  await expect(p.getByText("Developer details")).toBeVisible();
  await go("Home");
  await btn(p, "Start Listening").click();
  await expect(btn(p, "Stop Listening")).toBeVisible();
  for (const title of ["About", "Developer", "User Guide"]) {
    await go(title);
    await expect(btn(p, "Stop Listening")).toBeVisible();
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
      320,
    );
    if (title === "About") await expect(p.locator("dl")).toContainText("Hz");
  }
  await btn(p, "Stop Listening").click();
  await go("Home");
  await expect(btn(p, "Start Listening")).toBeVisible();
});
test("portfolio link is available across views", async ({ page: p }) => {
  const badge = p.locator(".portfolioBadge");
  await badge.hover();
  await expect(badge.locator("span")).toHaveCSS("opacity", "1");
  await p.getByRole("link", { name: "Developer", exact: true }).click();
  for (const link of [badge, p.locator("a.resource").first()]) {
    await expect(link).toHaveAttribute(
      "href",
      "https://arpandutta.vercel.app/",
    );
    await expect(link).toHaveAttribute("target", "_blank");
  }
});
