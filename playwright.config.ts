import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 120000,
  workers: 1,
  use: {
    baseURL: process.env.CARVE_URL || "http://localhost:3000",
    channel: "chrome",
    actionTimeout: 40000,
  },
});
