import test from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
for (const engine of [chromium, webkit]) {
  test(engine.name() + " sourcing workflows", async () => {
    const browser = await engine.launch(
      engine === chromium ? { channel: "chrome" } : {},
    );
    try {
      for (const width of [1360, 375]) {
        const page = await browser.newPage({
          viewport: { width, height: 812 },
          hasTouch: width === 375,
        });
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.setDefaultTimeout(10000);
        await page.goto(base, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(".cluster b");
        assert.equal(await page.locator(".symbol span").count(), 0);
        assert.equal(await page.locator("aside .row").count(), 15);
        assert.equal(
          await page.evaluate(() => document.body.scrollWidth),
          width,
        );
        const input = page.locator("input");
        await input.fill("DNR");
        const result = page.locator(".results button");
        if (width === 375) await result.tap();
        else await result.click();
        await page.waitForSelector(".leaflet-popup");
        assert.match(
          await page.locator(".leaflet-popup").innerText(),
          /DNR Springleaf/,
        );
        assert.equal(await page.locator(".near").count(), 2);
        assert.match(await page.locator("aside").innerText(), /560034/);
        await page.locator(".reset").click();
        await page.waitForSelector(".house", { state: "detached" });
        await input.fill("Whitefield");
        await input.press("Enter");
        await page.waitForSelector("aside h2");
        assert.match(await page.locator("aside h2").first().innerText(), /7/);
        await page.locator(".reset").click();
        await page.route("**/api/transit?*", (route) =>
          route.fulfill({ status: 503, body: "" }),
        );
        await page.locator("nav button").first().click();
        await page.waitForSelector(".toast");
        await page.locator(".reset").click();
        assert.equal(await page.locator("nav [aria-pressed=true]").count(), 0);
        assert.deepEqual(errors, []);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  });
}
