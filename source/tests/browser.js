import { preview } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fs.existsSync(".browsers")
  ? process.cwd() + "/.browsers"
  : "";
const { chromium, webkit } = await import("playwright");
const server = await preview({
  base: "/creek/",
  preview: { port: 4189, host: "127.0.0.1", strictPort: true },
});
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: process.env.CHANNEL || "msedge" } : {},
    );
    try {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      const p = await context.newPage();
      p.setDefaultTimeout(8000);
      let audio = 0;
      p.on("request", (r) => {
        if (r.url().includes(".mp3")) audio++;
      });
      p.on("pageerror", console.error);
      const click = async (t) => {
        await p.getByRole("button", { name: t, exact: true }).last().tap();
        await p.waitForTimeout(70);
      };
      const plot = async (i) => {
        await p.locator('[data-plot="' + i + '"]').tap();
        await p.waitForTimeout(70);
      };
      const shot = async (t) =>
        p.screenshot({ path: "docs/" + engine.name() + "-" + t + ".png" });
      const state = () =>
        p.evaluate(
          () =>
            new Promise((resolve) => {
              const r = indexedDB.open("xiaoman-creek");
              r.onsuccess = () => {
                const a = r.result
                  .transaction("farm")
                  .objectStore("farm")
                  .get("main");
                a.onsuccess = () => {
                  resolve(a.result);
                  r.result.close();
                };
              };
            }),
        );
      await p.goto("http://127.0.0.1:4189/creek/?classic");
      await p.waitForTimeout(500);
      await shot("start");
      await click("静音进入");
      await click("新农场");
      await click("去田里");
      await p.waitForTimeout(2500);
      await shot("farm");
      await click("订单");
      await shot("orders");
      await click("关闭");
      await plot(0);
      await plot(4);
      await p.locator(".task").tap();
      await p.waitForTimeout(130);
      for (let i of [0, 2, 4, 5]) await plot(i);
      await click("浇水");
      for (let k = 0; k < 6; k++) await plot(k);
      await click("圈舍");
      await click("一键喂足");
      await click("关闭");
      await p.reload();
      await click("静音进入");
      const a = await state();
      assert.deepEqual(
        [a.gold, a.bag[27], a.bag[43], a.d, a.taken.length],
        [90, 0, 2, 1, 0],
      );
      await click("收工");
      await shot("sleep");
      await click("再忙一会");
      assert.equal((await state()).d, 1);
      await click("收工");
      await click("去春2 日");
      await click("收本区");
      await p.locator(".scene button").nth(2).tap();
      await click("领取");
      await click("关闭");
      const c = await state();
      assert.deepEqual([c.bag[0], c.bag[1], c.bag[16], audio], [4, 2, 2, 0]);
      console.log(engine.name(), "A01 A02 OK");
      await click("断桥");
      await click("预览");
      await p.getByRole("button", { name: "修复", exact: true }).first().tap();
      await click("确认");
      await click("关闭");
      assert.equal((await state()).fixed[0], 2);
      await click("小摊");
      await click("卖 18 金");
      await click("关闭");
      await click("集市");
      await click("出售");
      await click("出售");
      await click("最大");
      await click("出售");
      await click("关闭");
      assert.equal((await state()).gold, 144);
      for (let [width, height] of [
        [320, 568],
        [375, 667],
        [393, 852],
        [430, 932],
        [844, 390],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(200);
        await p.locator('[data-plot="5"]').scrollIntoViewIfNeeded();
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await click("收工");
        await click("再忙一会");
      }
      const importSave = async (obj) => {
        await click("设置");
        await click("导入备份");
        await p
          .locator("input[type=file]")
          .setInputFiles({
            name: "save.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(obj)),
          });
        await click("确认");
        await p.waitForTimeout(200);
      };
      const original = await state();
      for (let d of [11, 21, 31, 41]) {
        await importSave({ ...original, d });
        assert.equal((await state()).d, d);
        await p.locator("#toast").evaluate((el) => (el.textContent = ""));
        await shot("day" + d);
      }
      await click("设置");
      await click("恢复备份 / 回到上次收工前");
      await click("导入前 · 第 31 天");
      await click("确认");
      assert.equal((await state()).d, 31);
      await click("设置");
      await click("开启声音");
      await p.waitForTimeout(500);
      await click("关闭");
      const supports = await p.evaluate(
        () => !!(window.AudioContext || window.webkitAudioContext),
      );
      if (supports) assert(audio > 0);
      else console.log("Web Audio unsupported, silent mode");
      await click("农场");
      await click("村民");
      await click("拜访");
      await click("聊天");
      await click("关闭");
      assert.equal((await state()).love[2], 1);
      console.log(engine.name(), "A03 sizes import rollback sound chat OK");

      if (engine === chromium) {
        const other = await p.context().newPage();
        await other.goto(p.url());
        await other.getByRole("button", { name: "静音进入" }).click();
        await click("收工");
        await click("去冬2 日");
        await other.getByRole("button", { name: "收工" }).click();
        await other.getByRole("button", { name: "去冬2 日" }).click();
        await other
          .getByText("另一页面已保存", { exact: false })
          .waitFor({ timeout: 3000 });
        await other.close();
        await p.bringToFront();
        assert.equal((await state()).d, 32);
        await p.evaluate(() => {
          const f = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function (...args) {
            if (args[1] === "main") {
              this.transaction.abort();
              IDBObjectStore.prototype.put = f;
              return;
            }
            return f.apply(this, args);
          };
        });
        await click("收工");
        await click("去冬3 日");
        await p.getByText("保存失败", { exact: false }).waitFor();
        assert.equal((await state()).d, 32);
        await click("重试");
        assert.equal((await state()).d, 33);
        await p.context().setOffline(true);
        await click("收工");
        await click("去冬4 日");
        assert.equal((await state()).d, 34);
        await p.context().setOffline(false);
        console.log("stale revision, abort, retry, offline OK");
        const results = await p.evaluate(
          async (files) => {
            let result = {};
            for (const file of files) {
              let bytes = await (
                await fetch("./audio/" + file.id + ".mp3")
              ).arrayBuffer();
              const ctx = new OfflineAudioContext(
                1,
                Math.ceil(file.seconds * 2 * 32000),
                32000,
              );
              const buffer = await ctx.decodeAudioData(bytes);
              const src = ctx.createBufferSource();
              src.buffer = buffer;
              src.loop = true;
              src.connect(ctx.destination);
              src.start();
              let data = (await ctx.startRendering()).getChannelData(0),
                peak = 0;
              for (let x of data) peak = Math.max(peak, Math.abs(x));
              result[file.id] = {
                duration: buffer.duration,
                decoded: buffer.length * 4,
                peak,
              };
            }
            return result;
          },
          JSON.parse(fs.readFileSync("docs/audio.json")),
        );
        for (let x of Object.values(results)) assert(x.peak > 0.001);
        fs.writeFileSync("docs/decode.json", JSON.stringify(results, null, 2));
        await click("设置");
        await click("导出备份");
        const [download] = await Promise.all([
          p.waitForEvent("download"),
          click("下载 JSON"),
        ]);
        const snapshot = JSON.parse(
          fs.readFileSync(await download.path(), "utf8"),
        );
        assert.deepEqual(snapshot, await state());
        await click("关闭");
        const spare = await browser.newContext({
          viewport: { width: 375, height: 667 },
          isMobile: true,
          hasTouch: true,
        });
        const fresh = await spare.newPage();
        await fresh.goto(p.url());
        await fresh.getByText("导入备份").tap();
        await fresh
          .locator("input[type=file]")
          .setInputFiles(await download.path());
        await fresh.getByRole("button", { name: "确认", exact: true }).tap();
        await fresh
          .getByText("冬4 日", { exact: false })
          .first()
          .waitFor({ timeout: 4000 });
        await spare.close();
        await p.route("**/rain.mp3", (r) => r.fulfill({ status: 404 }));
        await p.route("**/tiles.mp3", (r) => r.fulfill({ body: "bad" }));
        await click("设置");
        if (await p.getByText("开启声音").count()) await click("开启声音");
        await click("关闭");
        await importSave({ ...snapshot, d: 3 });
        await click("收工");
        await click("去春4 日");
        assert.equal((await state()).d, 4);
        await importSave({
          ...snapshot,
          d: 31,
          fixed: [2, 11, 21, 31],
          album: [],
        });
        await click("收工");
        await click("去冬2 日");
        await p.getByText("溪边长桌").first().waitFor();
        await shot("lantern");
        await click("收进相册 · 继续经营");
        assert.equal((await state()).album.length, 1);
        console.log("export, independent import, audio faults, finale OK");
        await p.evaluate(
          () =>
            new Promise((resolve) => {
              let r = indexedDB.open("xiaoman-creek");
              r.onsuccess = () => {
                let tx = r.result.transaction("farm", "readwrite");
                tx.objectStore("farm").put({ schemaVersion: 2 }, "main");
                tx.oncomplete = () => resolve();
              };
            }),
        );
        await p.reload();
        await p.getByText("恢复备份").first().waitFor();
        assert.deepEqual(await state(), { schemaVersion: 2 });
        console.log("26 assets rendered, corrupt save preserved");
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  server.httpServer.close();
}
