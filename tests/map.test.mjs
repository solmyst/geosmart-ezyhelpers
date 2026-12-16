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
        await input.fill("Whitefield");
        await input.press("Enter");
        await page.getByText("Plan 3 nearby visits").click();
        await page.waitForSelector(".visit b");
        assert.equal(await page.locator(".stop").count(), 3);
        await page.getByText("Copy plan").click();
        await page.waitForFunction(() =>
          document
            .querySelector(".planner [role=status]")
            ?.textContent.match(/copied|Select/),
        );
        for (let i = 0; i < 3; i++)
          await page
            .locator(".stop button[aria-label^=Remove]")
            .first()
            .click();
        await input.fill("Whitefield");
        await input.press("Enter");
        await page.getByText("Show all", { exact: true }).click();
        await page.waitForSelector(".house b");
        assert.equal(await page.locator(".house").count(), 7);
        for (const name of [
          "Prestige Ozone",
          "Prestige Lakeside Habitat",
          "Adarsh Palm Meadows",
        ]) {
          await page
            .getByRole("button", { name: "Add " + name, exact: true })
            .click();
        }
        await page.locator(".planButton").click();
        await page.waitForSelector(".visit b");
        assert.equal(await page.locator(".visit").count(), 3);
        await page.getByText("Optimize order").click();
        assert.match(await page.locator(".stop").nth(1).innerText(), /Adarsh/);
        await page
          .getByRole("button", { name: "Move up Adarsh Palm Meadows" })
          .click();
        assert.match(await page.locator(".stop").first().innerText(), /Adarsh/);
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForFunction(
          () =>
            document.querySelector(".planButton strong")?.textContent === "3",
        );
        await page.locator(".planButton").click();
        await page
          .getByRole("button", { name: "Remove Prestige Ozone" })
          .click();
        assert.equal(await page.locator(".stop").count(), 2);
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
