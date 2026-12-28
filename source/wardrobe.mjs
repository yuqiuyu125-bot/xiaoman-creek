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
      let pendingCostume;
      await p.route("**/*", async (r) => {
        const path =
          new URL(r.request().url()).pathname.split("/xiaoman-creek/")[1] ||
          "index.html";
        if (
          !/^(index.html|assets\/index-[a-zA-Z0-9_-]+\.(js|css)|(mobile|village|lan-walk|lan-acts|role-[0-9]+|closet)\.webp|(closet-portraits|(lan-walk|lan-acts|role-[0-9]+)-color)\.jpg|audio\/(title|spring|rain).mp3)$/.test(
            path,
          )
        )
          return r.abort();
        if (path === "role-9-color.jpg" && pendingCostume) await pendingCostume;
        return r.fulfill({ path: "dist/" + path });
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
      
await tap("衣橱")
const rack=p.locator(".rack button")
assert.equal(await rack.count(),11)
await tap(/浪花茶馆/)
await shot("ward")
for(let i=0;i<11;i++){await rack.nth(i).tap();assert.equal(await p.locator("#model").getAttribute("data-look"),String(i))}
await tap(/云朵幼龙/,"右转","行走");await shot('dragon')
assert(await p.locator('.closet .full').isDisabled())
await tap(/稻田精灵/,/换上/,"关闭")
await shot("yellow")
await tap("衣橱",/山野来客/,/解锁并换上/,"取消")
assert.match(await p.locator(".balance").innerText(),/60/)
await tap(/解锁并换上/,"确认")
assert.match(await p.locator(".balance").innerText(),/20/)
let finishCostume;
pendingCostume = new Promise((resolve) => { finishCostume = resolve; });
await p.reload({waitUntil:"domcontentloaded"});
try {
  await tap("静音进入", "衣橱");
  await p.locator('#model[data-status="ready"][data-motion="loading"]').waitFor();
} finally {
  finishCostume();
}
await p.locator('#model[data-motion="ready"]').waitFor();
assert.equal(await p.locator("#model").getAttribute("data-look"),"9")
await tap(/浪花茶馆/,/换上/,/山野来客/,/换上/)
assert.match(await p.locator(".balance").innerText(),/20/)
await tap(/浪花茶馆/,/换上/,"关闭")
await shot("bluelook")
await tap("收工","去春2 日","溪边",/浅滩钓鱼/);await shot("bluefish")
await tap("关闭","收工","去春3 日","溪边",/挑战泥团/,/挥杖/);await shot("bluefight")
await tap("关闭","衣橱")
await p.setViewportSize({width:320,height:568});await shot("compact")
assert(await p.locator(".body").evaluate(e=>e.scrollWidth<=e.clientWidth+1))
assert.deepEqual(errors,[])
console.log(eng.name(),"wardrobe pass")
}finally{await b.close()}
}}finally{}
