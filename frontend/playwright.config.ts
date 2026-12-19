import { defineConfig } from "@playwright/test";
export default defineConfig({
  use: {
    baseURL: "http://127.0.0.1:3000",
    browserName:
      process.env.BROWSER_CHANNEL === "firefox" ? "firefox" : "chromium",
    channel:
      process.env.BROWSER_CHANNEL === "firefox"
        ? undefined
        : process.env.BROWSER_CHANNEL || "msedge",
    reducedMotion: "reduce",
  },
});
