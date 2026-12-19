import { defineConfig } from "@playwright/test"
const baseURL = "http://127.0.0.1:3197"
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 40000,
  use: {
    baseURL,
    locale: "ru-RU",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm start",
    url: baseURL,
    env: { PORT: "3197", HOST: "127.0.0.1", DB_PATH: ":memory:" },
    reuseExistingServer: false,
  },
})
