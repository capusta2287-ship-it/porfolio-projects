import { defineConfig } from "@playwright/test";

const port = Number(process.env.TEST_PORT || 3112);
const baseURL = "http://localhost:" + port;

export default defineConfig({
  testDir: "./tests",
  outputDir: "./work/test-results",
  workers: 2,
  timeout: 60000,
  use: {
    baseURL,
    locale: "ru-RU",
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      // Composite WebGL directly, including on headless CI machines.
      args: [
        "--no-proxy-server",
        "--enable-gpu",
        "--use-gl=angle",
        "--use-angle=swiftshader",
      ],
    },
  },
  webServer: {
    command: "npm run start -- -p " + port,
    url: baseURL,
    reuseExistingServer: true,
  },
});
