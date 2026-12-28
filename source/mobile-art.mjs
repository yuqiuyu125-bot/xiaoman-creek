import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium, devices, webkit } from "playwright";

const live = process.argv[2];
const game = new URL(live ?? "https://mobile-art.test/xiaoman-creek/");

for (const [engine, device] of [
  [webkit, "iPhone SE"],
  [chromium, "Pixel 7"],
]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: "msedge" } : {},
  );
  try {
    const page = await browser.newPage(devices[device]);
    page.setDefaultTimeout(15000);
    const errors = [];
    const loaded = new Set();
    let holdMotion;
    const delayedMotion = new Promise((resolve) => {
      holdMotion = resolve;
    });
    let failMotion = true;
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (response.ok()) loaded.add(new URL(response.url()).pathname);
    });
    await page.route(game.origin + "/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith(".webp") || path.includes("/audio/")) {
        return route.abort();
      }
      if (failMotion && path.endsWith("/role-7-color.jpg")) {
        await delayedMotion;
        return route.abort();
      }
      if (live) return route.continue();
      const file = path.slice(game.pathname.length) || "index.html";
      return route.fulfill({ path: resolve("dist", file) });
    });
    const tap = (name) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .last()
        .tap();
    const model = page.locator("#model");
    const drawCheck = (canvas) => {
      const { data } = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height);
      return data.some((value, index) => index % 4 === 3 && value > 0);
    };

    await page.goto(game.href);
    await page.waitForFunction(() => {
      const cover = document.querySelector(".cover");
      return (
        cover && getComputedStyle(cover).backgroundImage.includes("mobile.jpg")
      );
    });
    await tap("静音进入");
    await tap("新农场");
    await tap("去田里");
    await page.waitForFunction(() => {
      const vista = document.querySelector(".vista");
      return (
        vista && getComputedStyle(vista).backgroundImage.includes("mobile.jpg")
      );
    });
    await tap("衣橱");
    await page.waitForFunction(
      drawCheck,
      await page.locator('canvas[data-skin="7"]').elementHandle(),
    );
    await tap(/浪花茶馆/);
    await page.locator('#model[data-look="1"][data-motion="ready"]').waitFor();
    assert(await model.evaluate(drawCheck));

    await tap(/稻田精灵/);
    await page
      .locator(
        '#model[data-look="7"][data-status="ready"][data-motion="loading"]',
      )
      .waitFor();
    assert(await model.evaluate(drawCheck));
    const portrait = await model.evaluate((canvas) => canvas.toDataURL());
    assert(
      await page.getByRole("button", { name: /换上.*稻田精灵/ }).isEnabled(),
    );
    holdMotion();
    await page.locator('#model[data-motion="unavailable"]').waitFor();
    assert.equal(
      await model.evaluate((canvas) => canvas.toDataURL()),
      portrait,
    );
    failMotion = false;
    await page.locator(".rack button").filter({ hasText: "稻田精灵" }).tap();
    await page.locator('#model[data-look="7"][data-motion="ready"]').waitFor();
    await tap(/换上.*稻田精灵/);
    await page.locator('#model[data-look="7"][data-status="ready"]').waitFor();
    assert.match(
      await page.getByRole("button", { name: "正在穿戴" }).innerText(),
      /正在穿戴/,
    );

    for (const file of [
      "mobile.jpg",
      "closet-portraits.jpg",
      "lan-acts-color.jpg",
      "lan-walk-color.jpg",
      "role-7-color.jpg",
    ]) {
      assert(
        loaded.has(game.pathname + file),
        `Missing fallback response: ${file}`,
      );
    }
    assert.deepEqual(errors, []);
    console.log(device + " passed with WebP requests blocked");
  } finally {
    await browser.close();
  }
}
