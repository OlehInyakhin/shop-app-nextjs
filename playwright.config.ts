import { defineConfig, devices } from "@playwright/test";

const PORT = 3111;

// Runs against a production build (`npm run build` first) and the dev store.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // The installed Chrome, so no browser download is needed.
    channel: "chrome",
    // Parallel headless Chrome windows sharing the GPU can stop drawing frames.
    launchOptions: { args: ["--disable-gpu"] },
    trace: "retain-on-failure",
    // Parallel headless Chrome can stall the drawer's exit transition.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], channel: "chrome" },
      grep: /@mobile/,
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: false,
  },
});
