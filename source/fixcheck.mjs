import { chromium, webkit } from "playwright";

import assert from "node:assert/strict";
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
      await p.route("**/*", (r) => {
        const path =
          new URL(r.request().url()).pathname.split("/xiaoman-creek/")[1] ||
          "index.html";
        if (
          !/^(index.html|assets\/index-[a-zA-Z0-9_-]+\.(js|css)|(mobile|village|lan-walk|lan-acts|role-[0-9]+|closet).webp|audio\/(title|spring|rain).mp3)$/.test(
            path,
          )
        )
          return r.abort();
        return r.fulfill({ path: "dist/" + path });
      });
      await p.addInitScript(() => {
        window.steps = [];
        window.played = [];
        const proto = CanvasRenderingContext2D.prototype,
          orig = proto.translate;
        proto.translate = function (x, y) {
          if (this.canvas.id === "valley" && y > 350)
            window.steps.push([x / 5, y / 5]);
          return orig.call(this, x, y);
        };
        if (!window.AudioBufferSourceNode) return;
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.loop)
            window.played.push([
              this.buffer.duration,
              performance.now(),
              args[1],
            ]);
          return start.apply(this, args);
        };
        const fetchOrig = window.fetch;
        window.fetch = async (...args) => {
          const r = await fetchOrig(...args);
          if (!/(title|spring|rain).mp3/.test(args[0])) return r;
          const data = new Uint8Array(await r.arrayBuffer());
          return new Response(
            new ReadableStream({
              start(c) {
                c.enqueue(data.slice(0, 49152));
                setTimeout(() => {
                  window.tail = performance.now();
                  c.enqueue(data.slice(49152));
                  c.close();
                }, 1800);
              },
            }),
          );
        };
      });
      await p.goto("https://village.test/xiaoman-creek/");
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
          path: "docs/" + eng.name() + "-offline-" + label + ".png",
        });
      await tap("静音进入", "新农场", "去田里");
      await p.waitForTimeout(500);
      await shot("start");

      assert.equal(
        await p
          .locator("#valley")
          .evaluate(
            (c) =>
              getComputedStyle(c).userSelect ||
              getComputedStyle(c).webkitUserSelect,
          ),
        "none",
      );
      await point(24, 137);
      await p.getByRole("dialog", { name: "圈舍" }).waitFor();
      const steps = await p.evaluate(() => window.steps);
      assert(steps.some(([x, y]) => y >= 99 && y < 108 && x >= 55));
      assert(!steps.some(([x, y]) => y >= 98 && y <= 108 && x < 55));
      await tap("关闭");
      await tap("收工", "去春2 日", "溪边", /浅滩钓鱼/);
      await shot("fish");
      await tap(/逐拍练习/, "等待鱼漂下沉");
      await shot("bite");
      await tap(/提竿/, "收线", "收线", "放线", "收线", "放线", "收线");
      console.log(await p.locator(".tripbody").innerText());
      assert.match(await p.locator(".tripbody").innerText(), /成功上岸/);
      if (await p.evaluate(() => !!window.AudioBufferSourceNode)) {
        await p.evaluate(() => localStorage.clear());
        await p.reload();
        await tap("有声进入");
        await p.waitForTimeout(3200);
        const a = await p.evaluate(() => [window.played, window.tail]);
        console.log(eng.name(), a);
        assert(a[0].some(([d]) => d > 50));
        assert(a[0].some(([d, t]) => d < 5 && t < a[1]));
      } else console.log("Web Audio unavailable in this build");
      assert.deepEqual(errors, []);
      console.log(eng.name(), "village pass");
    } finally {
      await b.close();
    }
  }
} finally {
}
