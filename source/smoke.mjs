import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const eng of [chromium, webkit]) {
  const b = await eng.launch(eng === chromium ? { channel: "msedge" } : {});
  try {
    let p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    p.on("pageerror", (e) => console.log("ERROR", e.message));
    p.setDefaultTimeout(11000);
    const t = async (...args) => {
      for (let name of args) {
        await p
          .getByRole("button", { name, exact: typeof name === "string" })
          .last()
          .tap();
        await p.waitForTimeout(90);
      }
    };
    const snap = (name) =>
      p.screenshot({ path: "docs/" + eng.name() + "-" + name + ".png" });
    await p.goto("http://127.0.0.1:4197/?classic");
    await t(
      "静音进入",
      "新农场",
      "去田里",
      "集市",
      /萝卜种.*买入/,
      "+5",
      "+10",
      "+50",
    );
    assert.equal(await p.locator("#amount").inputValue(), "15");
    await snap("amount");
    await t(
      "买入",
      "关闭",
      "收本区",
      "集市",
      "出售",
      "出售",
      "动用预留",
      "+5",
      "出售",
      "确认",
      "关闭",
      "收工",
      "去春2 日",
      "溪边",
    );
    await snap("trip");
    await t(
      /浅滩钓鱼/,
      /逐拍练习/,
      "等待鱼漂下沉",
      /提竿/,
      "收线",
      "收线",
      "放线",
      "收线",
      "放线",
      "收线",
    );
    console.log(await p.locator(".tripbody").innerText());
    await t("关闭", "收工", "去春3 日", "溪边", /挑战泥团/);
    await snap("battle");
    await t("护身点灯", /照影/, /挥杖/, /挥杖/);
    console.log(await p.locator(".tripbody").innerText());
    await p.reload();
    await t("静音进入", "溪边");
    assert.match(await p.locator(".tripbody").innerText(), /溪印 2/);

    await t(/挑战灯影狸/, /挥杖/, "护身点灯", /照影/, /挥杖/, /挥杖/);
    assert.match(await p.locator(".tripbody").innerText(), /钻回了竹林/);
    await t("返回溪边", /挑战泥团/, "护身点灯", /照影/, /挥杖/, /挥杖/);
    assert.match(await p.locator(".tripbody").innerText(), /练习完成/);
    await t("返回溪边", /浅滩钓鱼/, /实时抛竿/, /提竿/);
    await snap("fishing");
    await p.waitForTimeout(8400);
    assert.match(await p.locator(".tripbody").innerText(), /鱼跑了/);
    await t("返回溪边");
    assert.match(await p.locator(".tripbody").innerText(), /溪印 2/);
    console.log(eng.name(), "ok");
  } finally {
    await b.close();
  }
}
