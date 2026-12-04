import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
});
await page.goto("http://localhost:6106/playground/all.html", {
  waitUntil: "networkidle",
});
await page.locator(".tile").first().waitFor();
await page.waitForFunction(() => document.querySelectorAll(".tile").length > 100);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1200);
await page.screenshot({
  path: "screenshots/all-components.png",
  fullPage: true,
});
console.log(
  await page.evaluate(() => ({
    tiles: document.querySelectorAll(".tile").length,
    size: {
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    },
  })),
);
await browser.close();
