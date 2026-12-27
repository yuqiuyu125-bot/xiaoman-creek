import { chromium, webkit } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  base: "/xiaoman-creek/",
  preview: { host: "127.0.0.1", port: 4291, strictPort: true },
});
try {
  for (const eng of [chromium, webkit]) {
    let b = await eng.launch(eng === chromium ? { channel: "msedge" } : {});
    try {
      let p = await b.newPage({
        isMobile: true,
        hasTouch: true,
        viewport: { width: 390, height: 844 },
      });
      p.setDefaultTimeout(8000);
      const errors = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(e.message);
      });
      await p.goto("http://127.0.0.1:4291/xiaoman-creek/");
      const tap = async (...args) => {
        for (let name of args) {
          await p.getByRole("button", { name, exact: true }).last().tap();
          await p.waitForTimeout(110);
        }
      };
      const point = async (x, y) => {
        let a = await p.locator("#valley").boundingBox();
        await p.touchscreen.tap(
          a.x + (a.width * x) / 94,
          a.y + (a.height * y) / 167,
        );
      };
      const shot = async (label) =>
        p.screenshot({
          path: "docs/" + eng.name() + "-village-" + label + ".png",
        });
      await tap("静音进入", "新农场", "去田里");
      await p.waitForTimeout(500);
      await shot("start");
      await point(56, 107);
      await p.waitForTimeout(900);
      await shot("walk");
      await point(75, 118);
      await p.getByRole("dialog", { name: "溪边漫步" }).waitFor();
      await tap("关闭");
      await point(78, 28);
      await p.getByRole("dialog", { name: "修复册" }).waitFor();
      await tap("关闭", "收本区", "村务");
      await p.locator(".task").tap();
      await p.waitForTimeout(200);
      await tap("关闭");
      for (let k of [0, 2, 4, 5]) {
        await p.locator('[data-plot="' + k + '"]').tap();
        await p.waitForTimeout(150);
      }
      await tap("浇水");
      for (let k = 0; k < 6; k++) {
        await p.locator('[data-plot="' + k + '"]').tap();
        await p.waitForTimeout(130);
      }
      await tap(
        "村务",
        "圈舍",
        "一键喂足",
        "关闭",
        "收工",
        "去春2 日",
        "收本区",
        "村务",
        "圈舍",
        "领取",
        "关闭",
        "村务",
        "修复册",
        "预览",
      );
      await p.getByRole("button", { name: "修复", exact: true }).first().tap();
      await tap("确认", "关闭");
      await point(78, 28);
      await p.getByRole("dialog", { name: "村民" }).waitFor();
      await tap("关闭");
      await shot("bridge");
      await p.reload();
      await tap("静音进入", "设置", "经典农场");
      await p.locator(".scene").waitFor();
      await tap("设置", "回到村庄");
      for (let [width, height] of [
        [320, 568],
        [430, 932],
        [844, 390],
      ]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(240);
        await shot(width);
      }
      assert.deepEqual(errors, []);
      console.log(eng.name(), "village pass");
    } finally {
      await b.close();
    }
  }
} finally {
  server.httpServer.close();
}
