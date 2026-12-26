import { sceneMotion } from "./motion.ts";
import { packet } from "./crops.ts";
import "./style.css";
import {
  gift,
  price,
  names,
  days,
  season,
  date,
  weather,
  recipes,
  quick,
  goods,
  people,
  likes,
  words,
  projects,
  fees,
  opens,
  souvenir,
  costs,
  builds,
  animalNames,
} from "./data.ts";
import {
  initial,
  applyAction,
  parse,
  ready,
  shelf,
  reward,
  count,
  tier,
  materials,
  reserve,
  type State,
} from "./game.ts";
import { draw } from "./art.ts";
import { icon } from "./icons.ts";
import * as db from "./db.ts";
import {
  AudioEngine,
  enable,
  settings,
  mix,
  loop,
  fx,
  titles,
} from "./audio.ts";
const $ = (id: string) => document.getElementById(id)!,
  root = $("game");
const esc = (x: string) =>
  x
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let s = initial(),
  exists = false,
  busy = false,
  started = false,
  broken: unknown,
  fault = "",
  zone = 0,
  tool = "播种",
  seed = 0,
  track = 0,
  timer = 0,
  scroll = 0;
let stack: { page: string; i: number; y: number }[] = [],
  callbacks: (() => unknown)[] = [];
let confirmAction: () => unknown,
  question = "",
  candidate: State,
  choice = [0, 0];
const page = () => stack.at(-1)?.page || "";
function msg(t: string) {
  $("toast").textContent = t;
  clearTimeout(timer);
  timer = window.setTimeout(() => ($("toast").textContent = ""), 2500);
}
function b(label: string, fn: () => unknown, cls = "", attr = "") {
  return (
    '<button class="' +
    cls +
    '" data-id="' +
    (callbacks.push(fn) - 1) +
    '" ' +
    attr +
    ">" +
    label +
    "</button>"
  );
}
const row = (title: string, actions = "", sub = "") =>
  '<div class="row"><div><b>' +
  title +
  "</b>" +
  (sub ? "<br><small>" + sub + "</small>" : "") +
  "</div>" +
  actions +
  "</div>";
function go(name: string, i = 0) {
  stack.push({ page: name, i, y: 0 });
  render();
  fx(name === "信箱" ? "paper" : "tap");
  if (name === "圈舍") animalSound(0);
  if (name === "农舍" && season(s.d) === 3) fx("step", 1);
}
function back() {
  stack.pop();
  render();
}
function close() {
  stack = [];
  render();
}
function ask(t: string, fn: () => unknown) {
  question = t;
  confirmAction = fn;
  go("确认");
}
const link = (p: string, i = 0, label = p, cls = "") =>
  b(label, () => go(p, i), cls);
function music() {
  track =
    !started || page() === "一封信"
      ? 0
      : page() === "溪边长桌"
        ? 7
        : page() === "四季小集"
          ? 6
          : weather(s.d) === "雨"
            ? 5
            : season(s.d) + 1;
  loop(
    [
      "title",
      "spring",
      "summer",
      "autumn",
      "winter",
      "rain",
      "fair",
      "lantern",
    ][track],
    0,
  );
  loop(
    track === 0
      ? ""
      : page() === "农舍" && season(s.d) === 3
        ? "fire"
        : track === 5
          ? "tiles"
          : ["birds", "cicada", "leaves", "snow"][season(s.d)],
    1,
  );
}
function animalSound(k: number) {
  if (Math.random() < 0.42) fx(["hen", "cow", "sheep"][k], 1);
}
let retry: () => unknown;
async function commit(next: State, act: string, done?: () => void) {
  if (busy) return;
  if (fault && exists && page() !== "保存异常" && act !== "import") {
    go("保存异常");
    return;
  }
  busy = true;
  const old = s;
  try {
    s = await db.save(exists ? s : undefined, next, act, broken);
  } catch (e) {
    fault = (e as Error).message;
    retry = () => commit(next, act, done);
    busy = false;
    go("保存异常");
    return;
  }
  exists = true;
  busy = false;
  fault = "";
  broken = undefined;
  started = true;
  if (page() === "保存异常") stack.pop();
  if (page() === "确认") stack.pop();
  const sound: Record<string, string> = {
    plant: "seed",
    water: "pour",
    irrigate: "pour",
    pick: "pick",
    basket: "pick",
    sell: "coin",
    stall: "coin",
    deliver: "order",
    repair: "build",
    build: "build",
    read: "paper",
  };
  fx(sound[act] || "tap");
  if (act === "feed" || act === "pet")
    animalSound(
      s.animals.find(
        (a, k) =>
          a.fed !== old.animals[k]?.fed || a.pet !== old.animals[k]?.pet,
      )?.kind || 0,
    );
  if (act === "sleep" || act === "import" || act === "new") {
    stack = [];
    zone = 0;
    seed = season(s.d) * 4;
    tool = "播种";
    scroll = 0;
  }
  if (
    act === "sleep" &&
    s.album.some((x) => x.startsWith("长桌")) &&
    !old.album.some((x) => x.startsWith("长桌"))
  )
    stack.push({ page: "溪边长桌", i: 0, y: 0 });
  if (act === "new") stack.push({ page: "一封信", i: 0, y: 0 });
  done?.();
  render();
  if (["pick", "basket"].includes(act) && !s.slow)
    document.querySelector("nav button:nth-child(4)")?.classList.add("bounce");
  msg(
    act === "sleep"
      ? date(s.d) +
          " · " +
          weather(s.d) +
          (s.d % 10 === 1 ? " · 记得导出备份" : "")
      : act === "repair"
        ? "修好了！记得导出备份"
        : act === "deliver"
          ? "交付成功 · +" + (s.gold - old.gold) + " 金"
          : act === "pet"
            ? "♥ 喜欢你的抚摸"
            : act === "pick" || act === "basket"
              ? "收获 " + (s.harvest - old.harvest) + " 份"
              : "已保存",
  );
}
function act(a: string, i = 0, n = 1, x = "", done?: () => void) {
  try {
    return commit(applyAction(s, a, i, n, x), a, done);
  } catch (e) {
    msg((e as Error).message);
  }
}
function plot(k: number) {
  const p = s.plots[k];
  if (ready(p)) return act("pick", k);
  if (tool === "采收" || (tool === "浇水" && !p)) return go("田地", k);
  if (!p) return s.bag[seed + 27] ? act("plant", k, seed) : go("种袋");
  if (tool === "浇水" && !p.wet) return act("water", k);
  go("田地", k);
}
const canvas = (v = -1) =>
  '<canvas width="195" height="120" data-v="' + v + '"></canvas>';
const money = (n: number) => n + " 金";
const list = (a: number[]) =>
  [...new Set(a)]
    .map((k) => names[k] + " " + s.bag[k] + "/" + count(a, k))
    .join("、");
const readyCount = (i: number) =>
  s.plots.slice(i * 6, i * 6 + 6).filter(ready).length;
function task() {
  const o = s.taken[0],
    empty = s.plots.filter((p) => !p).length,
    dry = s.plots.filter((p) => p && !p.wet && !ready(p)).length;
  if (o?.id === "first")
    return b(
      icon("订单") +
        "<strong>渡口的早饭 · 萝卜 " +
        Math.min(2, s.bag[0]) +
        "/2</strong>" +
        (s.bag[0] >= 2 ? "交付" : "30 金") +
        " ›",
      () => (s.bag[0] >= 2 ? act("deliver", 0, 1, o.id) : go("订单")),
      "task",
    );
  let [title, target] =
    s.d === 1 && s.guide
      ? empty
        ? ["给 " + empty + " 块空地播种", "种袋"]
        : dry
          ? ["还有 " + dry + " 块地要浇水", "浇水"]
          : s.animals.some((a) => !a.fed)
            ? ["去圈舍喂两只鸡", "圈舍"]
            : ["都忙完啦，收工吧", "收工"]
      : s.d === 2 && !s.fixed[0]
        ? ["卖货还是修桥？看看草图", "修复册"]
        : s.d % 10 === 0
          ? ["今天有四季小集", "四季小集"]
          : o
            ? [list(o.items), "订单"]
            : [
                "溪边修复册 · " + s.fixed.filter(Boolean).length + "/4",
                "修复册",
              ];
  return b(
    icon("订单") + "<strong>" + title + "</strong> ›",
    () => {
      if (target === "浇水") {
        tool = target;
        render();
      } else go(target);
    },
    "task",
  );
}
function farm() {
  const d = s.d,
    area = (title: string, x: number, y: number, target = title) =>
      b(
        "<span>" + title + "</span>",
        () => go(target),
        "",
        'style="left:' + x + "%;top:" + y + '%"',
      );
  return (
    "<header>" +
    link("日历", 0, icon(weather(d)) + date(d) + " · " + weather(d)) +
    link("账本", 0, icon("金") + s.gold) +
    b(icon("设置"), () => go("设置"), "", 'aria-label="设置"') +
    '</header><main class="s' +
    season(d) +
    '"><div class="scene">' +
    canvas() +
    area("农舍", 19, 35) +
    area(
      "信箱" + (!s.read.includes("信" + Math.min(2, d)) ? " •" : ""),
      35,
      51,
      "信箱",
    ) +
    area("圈舍" + (s.stock.some(Boolean) ? " •" : ""), 77, 34, "圈舍") +
    area(
      s.fixed[0] ? "小摊" : "断桥",
      46,
      72,
      s.fixed[0] ? "桥头小摊" : "修复册",
    ) +
    area(s.jobs.length ? "加工坊" : "坊 180", 86, 66, "加工坊") +
    area(gift.cat, 16, 77, "猫") +
    '</div><div class="bar">' +
    (s.plots.length === 6
      ? "<span>◆ " +
        esc(s.farm) +
        " · 一区</span><span>明日" +
        weather(d + 1) +
        (d % 10 === 9 || d % 10 === 0 ? " · 将换季" : "") +
        "</span>"
      : Array.from({ length: s.plots.length / 6 }, (_, i) =>
          b(
            i + 1 + "区 · " + readyCount(i),
            () => {
              zone = i;
              render();
            },
            zone === i ? "selected" : "",
          ),
        ).join("") + b("浇本区", () => act("irrigate", zone))) +
    '</div><div class="fields">' +
    s.plots
      .slice(zone * 6, zone * 6 + 6)
      .map((p, j) => {
        let k = zone * 6 + j;
        return b(
          '<canvas width="64" height="48" data-k="' +
            k +
            '"></canvas>' +
            (ready(p) ? icon("提篮") : "") +
            "<b>" +
            (!p
              ? "播种"
              : names[p.id] +
                (ready(p) ? " · 收" : p.wet ? " · 湿" : " · 浇")) +
            "</b>",
          () => plot(k),
          "plot " + (ready(p) ? "ripe" : ""),
          'data-plot="' + k + '"',
        );
      })
      .join("") +
    '</div><div class="dock">' +
    task() +
    '<div class="tools">' +
    ["播种", "浇水", "采收", "提篮"]
      .map((t) =>
        b(
          icon(t) +
            (t === "播种"
              ? names[seed] + " ×" + s.bag[seed + 27]
              : t === "提篮"
                ? "收本区"
                : t),
          () => {
            if (t === "提篮") return act("basket", zone);
            tool = t;
            if (t === "播种") go("种袋");
            else {
              render();
              msg(t === "采收" ? "点未熟地块查看详情" : "点作物浇水");
            }
          },
          tool === t ? "selected" : "",
        ),
      )
      .join("") +
    '</div><div class="status">' +
    link(
      "圈舍",
      0,
      "喂养 " + s.animals.filter((a) => a.fed).length + "/" + s.animals.length,
    ) +
    b("待浇 " + s.plots.filter((a) => a && !a.wet && !ready(a)).length, () => {
      tool = "浇水";
      render();
    }) +
    link("修复册", 0, "修复 " + s.fixed.filter(Boolean).length + "/4") +
    "</div></div></main><nav>" +
    ["农场", "订单", "集市", "背包", "收工"]
      .map((t, i) =>
        b(icon(t) + t, () => go(i ? t : "农舍"), i === 4 ? "hot" : ""),
      )
      .join("") +
    "</nav>"
  );
}
function render() {
  document.title = gift.title;
  const y = document.querySelector("main")?.scrollTop ?? scroll;
  const body = document.querySelector(".body") as HTMLElement;
  if (body && stack[Number(body.dataset.index)]?.page === body.dataset.page)
    stack[Number(body.dataset.index)].y = body.scrollTop;
  callbacks = [];
  const top = stack.at(-1);
  let html = started
    ? farm()
    : '<div class="start">' +
      canvas() +
      "<h1>" +
      gift.title +
      '</h1><h3>溪水长流 · 四季有信</h3><div class="intro">' +
      (exists
        ? "<b>" +
          esc(s.farm) +
          "</b><br>第 " +
          (Math.floor((s.d - 1) / 40) + 1) +
          " 年 · " +
          date(s.d) +
          " · " +
          money(s.gold)
        : gift.letter) +
      "</div>" +
      (fault
        ? "<p>" + esc(fault) + "</p>" + b("恢复备份", recovery)
        : ["有声进入", "静音进入"]
            .map((t, i) =>
              b(
                t,
                () => {
                  settings.mute = !!i;
                  enable();
                  db.prefs(settings);
                  if (exists) {
                    started = true;
                    render();
                  } else go("新农场");
                },
                settings.mute === !!i ? "ok" : "",
              ),
            )
            .join("") + link("导入备份")) +
      "<small>本机存档 · 只在收工时过一天</small></div>";
  if (top) {
    const p = top.page;
    html +=
      '<div class="shade"><section class="sheet" role="dialog" aria-label="' +
      p +
      '"><div class="bar">' +
      (stack.length > 1 ? b("‹", back, "", 'aria-label="返回"') : "") +
      "<h2>" +
      p +
      "</h2>" +
      b("×", close, "", 'aria-label="关闭"') +
      '</div><div class="body" data-index="' +
      (stack.length - 1) +
      '" data-page="' +
      p +
      '">' +
      panel(p, top.i) +
      "</div>" +
      (p === "收工"
        ? b("去" + date(s.d + 1), () => act("sleep", s.d), "full hot")
        : p === "确认"
          ? b("确认", confirmAction, "full ok")
          : "") +
      "</section></div>";
  }
  sceneMotion();
  root.innerHTML = html;
  const main = document.querySelector("main");
  if (main) main.scrollTop = y;
  if (top) document.querySelector(".body")!.scrollTop = top.y;
  document.querySelectorAll<HTMLCanvasElement>("canvas").forEach((c) => {
    if (c.dataset.packet !== undefined)
      return packet(c, Number(c.dataset.packet));
    const v = Number(c.dataset.v ?? -1),
      card = v <= -2 ? s.album.find((x) => x[0] === "春夏秋冬"[-v - 2]) : null;
    const paint = draw(
      c,
      card
        ? {
            ...s,
            d: (-v - 2) * 10 + 10,
            fixed: projects.map((t) => Number(card.includes(t))),
          }
        : s,
      v,
      c.closest(".body") !== null && page() === "溪边长桌",
    );
    if (paint) sceneMotion(c, paint, s.slow || !!top);
  });
  music();
}
let hold = 0,
  suppress = false;
root.onpointerdown = (e) => {
  const a = (e.target as Element).closest<HTMLElement>("[data-plot]");
  suppress = false;
  if (a)
    hold = window.setTimeout(() => {
      suppress = true;
      go("田地", Number(a.dataset.plot));
    }, 620);
};
root.onpointerup = root.onpointercancel = () => clearTimeout(hold);
root.onclick = (e) => {
  if (busy || suppress) return;
  const a = (e.target as Element).closest<HTMLElement>("button");
  if (a) callbacks[Number(a.dataset.id)]?.();
};

let backups: { name: string; raw: any }[] = [];
async function recovery() {
  try {
    backups = [
      { name: "上一笔", raw: await db.read("previous") },
      { name: "导入前", raw: await db.read("before") },
      ...((await db.read("nights")) || []).map((raw: State, k: number) => ({
        name: "收工前 " + (k + 1),
        raw,
      })),
    ].filter((x) => x.raw);
    go("恢复备份");
  } catch {
    msg("读取失败");
  }
}
function preview(raw: any) {
  try {
    candidate = parse(raw);
    ask(
      "恢复「" +
        esc(candidate.farm) +
        "」第 " +
        candidate.d +
        " 天，" +
        money(candidate.gold) +
        "？当前农场将被替换。",
      () => commit(candidate, "import"),
    );
  } catch (e) {
    msg((e as Error).message);
  }
}
function panel(p: string, i: number): string {
  const { d, bag, gold, animals, taken, orders } = s,
    q = season(d),
    all = [...taken, ...orders],
    crops = shelf(d);
  const have = goods
    .concat(Array.from({ length: 19 }, (_, k) => k))
    .filter((k) => bag[k]);
  const tabs = (a: string[]) =>
    '<div class="tabs">' + a.map((x) => link(x)).join("") + "</div>";
  const item = (k: number) => link("物品", k, names[k] + " ×" + bag[k]);
  switch (p) {
    case "新农场":
      return (
        "<p>第一次来？在这儿安个家吧。</p>" +
        b("新农场", () => commit(s, "new"), "full ok") +
        link("导入备份", 0, "导入备份", "full")
      );
    case "一封信":
    case "信箱":
      return (
        '<div class="letter">' +
        esc(s.name) +
        "，<br>" +
        gift.letter +
        "<br>—— " +
        gift.from +
        "</div>" +
        (p === "一封信"
          ? b("去田里", () => act("read", 0, 1, "信1", close), "full ok") +
            b("跳过引导", () => act("skip", 0, 1, "", close), "full")
          : (d > 1
              ? row(
                  "修桥草图",
                  b("查看", () => act("read", 0, 1, "信2", () => go("修复册"))),
                  "土豆两份，鸡蛋两枚。",
                )
              : "") +
            link("村民", 2, "邮员小砚") +
            b("领救急种子", () => act("help")))
      );
    case "确认":
      return "<p>" + question + "</p>" + b("取消", back, "full");
    case "田地": {
      const a = s.plots[i];
      return !a
        ? "空地，点种袋选种。"
        : row(
            names[a.id] + " · " + a.age + "/" + days(a.id) + " 天",
            ready(a)
              ? b("收取", () => act("pick", i, 1, "", close))
              : b(a.wet ? "已浇" : "浇水", () =>
                  act("water", i, 1, "", close),
                ) +
                  b("清除", () =>
                    ask("清除后不返种，确定吗？", () =>
                      act("clear", i, 1, "", close),
                    ),
                  ),
          );
    }
    case "种袋":
      return crops
        .map((k) =>
          row(
            names[k] + " ×" + bag[k + 27],
            b(bag[k + 27] ? "选种" : "去买", () => {
              if (!bag[k + 27]) return go("交易", k + 27);
              seed = k;
              tool = "播种";
              close();
            }),
            "最早 " + date(d + days(k)) + " 收获",
          ),
        )
        .join("");
    case "收工":
      return (
        "<p>还有 " +
        s.plots.filter((a) => a && !ready(a) && !a.wet).length +
        " 块地没浇，" +
        animals.filter((a) => !a.fed).length +
        " 只动物没吃饭。</p><p>待收 " +
        s.plots.filter(ready).length +
        " 格 · 圈舍 " +
        s.stock.reduce((a, b) => a + b, 0) +
        " 份 · 加工 " +
        s.jobs.filter((j) => j && j.due <= d).length +
        " 份</p><p>明天" +
        weather(d + 1) +
        (d % 10 === 0 ? "，即将换季，原有作物照常生长。" : "。") +
        "</p>" +
        b("再忙一会", close, "full")
      );
    case "圈舍":
      return (
        row(
          "饲料 ×" + bag[43],
          b("一键喂足", () => act("feed", -1), "ok"),
        ) +
        row(
          s.stock.map((v, k) => names[16 + k] + v).join(" "),
          b("领取", () => act("collect")),
        ) +
        animals
          .map((a, k) =>
            row(
              "鸡牛羊"[a.kind] + " · " + animalNames[k] + (a.pet ? " ♥" : ""),
              b("摸摸", () => act("pet", k)) +
                b(a.fed ? "已喂" : "喂食", () => act("feed", k)),
              (a.kind ? 2 : 1) +
                " 份饲料 · " +
                (a.kind === 2 && !a.wool
                  ? "还需 2 个喂养日"
                  : a.fed
                    ? "明日有" + names[16 + a.kind]
                    : "喂后明日有" + names[16 + a.kind]),
            ),
          )
          .join("") +
        tabs(["买入", "营造"])
      );
    case "订单":
      return (
        "<small>已接 " +
        taken.length +
        "/2 · 保留至交付或放弃</small>" +
        all
          .map(
            (o, k) =>
              (k === taken.length ? "<h3>今日委托</h3>" : "") +
              row(
                portrait(o.who) +
                  (o.id === "first" ? "渡口的早饭 · " : "") +
                  people[o.who] +
                  " +" +
                  reward(o) +
                  " 金",
                b("交付", () => act("deliver", k, 1, o.id), "ok") +
                  b(k < taken.length ? "放弃" : "接单", () =>
                    k < taken.length
                      ? ask("放弃这张订单？", () => act("drop", k, 1, o.id))
                      : act("accept", k, 1, o.id),
                  ) +
                  (s.fixed[1] && k >= taken.length
                    ? b("换单", () => act("refresh", k - taken.length))
                    : ""),
                [...new Set(o.items)]
                  .map((a) =>
                    link(
                      "物品",
                      a,
                      names[a] + " " + bag[a] + "/" + count(o.items, a),
                    ),
                  )
                  .join(""),
              ),
          )
          .join("") +
        link("村民")
      );
    case "集市":
    case "买入":
      return (
        tabs(["出售", "营造", "村民"]) +
        (s.fixed[2]
          ? b(
              s.flags.includes("fodder") ? "今日饲料已领" : "晒场 · 领两份饲料",
              () => act("fodder"),
              "full",
            )
          : "") +
        (d % 10 === 0 ? link("四季小集", 0, "四季小集", "full hot") : "") +
        '<div class="shop-title"><b>' +
        "春夏秋冬"[q] +
        "季种铺</b><span>" +
        icon("金") +
        money(gold) +
        "</span></div>" +
        [...crops.map((k) => k + 27), 43]
          .map((k) =>
            b(
              '<canvas aria-hidden="true" width="24" height="24" data-packet="' +
                (k - 27) +
                '"></canvas><strong>' +
                names[k] +
                '</strong><span class="shop-price">' +
                money(price[k]) +
                '</span><span class="shop-buy">买入</span>',
              () => go("交易", k),
              "shop-item",
            ),
          )
          .join("")
      );
    case "出售":
      return (
        "<p>库存共值 " +
        money(have.reduce((a, k) => a + bag[k] * price[k], 0)) +
        "，默认留出订单和修复材料。</p>" +
        have
          .map((k) =>
            row(
              names[k] + " ×" + bag[k],
              link("交易", k, "出售"),
              "单价 " + price[k] + " · 预留 " + reserve(s, k),
            ),
          )
          .join("")
      );
    case "交易": {
      const buy = i >= 27,
        max = buy ? Math.floor(gold / price[i]) : bag[i],
        keep = buy ? 0 : reserve(s, i),
        num = () => Number(($("amount") as HTMLInputElement).value);
      const quote = (n: number) =>
        "成交后 " + money(gold + price[i] * n * (buy ? -1 : 1));
      return (
        "<h3>" +
        names[i] +
        " · 单价 " +
        price[i] +
        "</h3>" +
        (buy
          ? "<p>背包 " +
            bag[i] +
            " 份 · " +
            (i === 43
              ? "每日喂养"
              : days(i - 27) + " 天成熟 · 收成卖 " + money(price[i - 27])) +
            "</p>"
          : "") +
        "<p>最多 " +
        max +
        " 份，预留 " +
        keep +
        ' 份</p><input id="amount" type="number" min="1" inputmode="numeric" value="1"> ' +
        b("最大", () => {
          let a = $("amount") as HTMLInputElement;
          a.value = String(Math.max(0, max - keep));
          a.dispatchEvent(new Event("input", { bubbles: true }));
        }) +
        '<p id="quote">' +
        quote(1) +
        "</p>" +
        b(
          buy ? "买入" : "出售",
          () => {
            const n = num(),
              deal = () => act(buy ? "buy" : "sell", i, n, "", back);
            if (keep && max - n < keep)
              ask("将动用预留材料。" + quote(n), deal);
            else deal();
          },
          "full ok",
        )
      );
    }
    case "背包":
    case "种子":
    case "农货":
    case "成品": {
      const ids = bag
        .map((_, k) => k)
        .filter(
          (k) =>
            bag[k] &&
            (p === "背包" ||
              (p === "种子"
                ? k >= 27
                : p === "农货"
                  ? k < 19
                  : k >= 19 && k < 27)),
        );
      return (
        tabs(["种子", "农货", "成品", "纪念册"]) +
        (ids
          .map((k) => row(item(k), link("交易", k, k >= 27 ? "买入" : "出售")))
          .join("") || "这里还空着。")
      );
    }
    case "物品":
      return (
        row(
          names[i] + " ×" + bag[i],
          i < 27 && bag[i] ? link("交易", i, "出售") : "",
          money(price[i]) +
            " · " +
            (i < 16
              ? "春夏秋冬"[Math.floor(i / 4)] + "季种植"
              : i < 19
                ? "圈舍喂养"
                : i < 27
                  ? "加工坊 · " +
                    (i === 26
                      ? "快熟菜两份和蛋"
                      : recipes[i - 19].map((k) => names[k]).join("、"))
                  : "集市买入"),
        ) +
        "可做 " +
        (goods
          .filter(
            (k) =>
              recipes[k - 19].includes(i) || (k === 26 && quick.includes(i)),
          )
          .map((k) => names[k])
          .join("、") || "无") +
        "<p>委托人 " +
        (all
          .filter((o) => o.items.includes(i))
          .map((o) => people[o.who])
          .join("、") || "无") +
        "</p>"
      );
    case "日历":
      return (
        "<h3>第 " +
        (1 + Math.floor((d - 1) / 40)) +
        " 年 · " +
        date(d) +
        "</h3>每季十天。第 3、7 日雨雪，第 10 日赶集。明日 " +
        date(d + 1) +
        " · " +
        weather(d + 1)
      );
    case "账本":
      return money(gold) + s.log.map((x) => row(esc(x))).join("");
    case "设置":
      return (
        (AudioEngine ? "" : "<p>当前浏览器不支持 Web Audio，可静音继续。</p>") +
        b(settings.mute ? "开启声音" : "总静音", () => {
          settings.mute = !settings.mute;
          enable();
          db.prefs(settings);
          render();
        }) +
        " " +
        b("恢复声音", () => {
          enable();
          music();
          fx();
        }) +
        "<p>" +
        (settings.mute ? "静音" : "曲目 · " + titles[track]) +
        "</p>" +
        ["音乐", "环境", "操作"]
          .map(
            (t, k) =>
              '<label class="row">' +
              t +
              '<input type="range" min="0" max="100" data-vol="' +
              k +
              '" value="' +
              settings.vol[k] +
              '"><output>' +
              settings.vol[k] +
              "</output></label>",
          )
          .join("") +
        b(s.slow ? "开启动画" : "减少动态", () => act("slow")) +
        b("跳过引导", () => act("skip")) +
        tabs(["导出备份", "导入备份", "个性化"]) +
        b("恢复备份 / 回到上次收工前", recovery, "full")
      );
    case "导出备份":
      return (
        "<p>请存到“文件”，或复制下方全文。</p>" +
        b(
          "下载 JSON",
          () => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(s)], { type: "application/json" }),
            );
            a.download = s.farm + "-第" + d + "天.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 30000);
          },
          "full ok",
        ) +
        "<textarea readonly>" +
        esc(JSON.stringify(s)) +
        "</textarea>"
      );
    case "导入备份":
      return '<input id="file" type="file" accept=".json,application/json"><p>限 2 MiB，可先预览。</p>';
    case "保存异常":
      return (
        esc(fault) +
        b("重试", () => retry()) +
        b("重载最新档", () => location.reload()) +
        link("导出备份")
      );
    case "恢复备份":
      return (
        backups
          .map((a) =>
            b(
              a.name + " · 第 " + Number(a.raw?.d) + " 天",
              () => preview(a.raw),
              "full",
            ),
          )
          .join("") +
        link("导入备份") +
        b("重载", () => location.reload())
      );
    default:
      return village(p, i);
  }
}
root.oninput = (e) => {
  const a = e.target as HTMLInputElement;
  if (a.id === "amount") {
    let k = stack.at(-1)!.i;
    $("quote").textContent =
      "成交后 " +
      money(s.gold + Number(a.value) * price[k] * (k >= 27 ? -1 : 1));
  }
  if (a.dataset.vol) {
    settings.vol[Number(a.dataset.vol)] = +a.value;
    a.nextElementSibling!.textContent = a.value;
    mix();
    db.prefs(settings);
  }
};
root.onchange = async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) {
    try {
      if (file.size > 2097152) return msg("文件过大");
      preview(JSON.parse(await file.text()));
    } catch {
      msg("无效文件");
    }
  }
};
async function start() {
  if (/MicroMessenger/i.test(navigator.userAgent)) {
    root.innerHTML =
      "<p>请在 Safari 打开</p><textarea readonly>" +
      esc(location.href) +
      "</textarea><button>复制网址</button>";
    root.querySelector("button")!.onclick = () =>
      navigator.clipboard
        .writeText(location.href)
        .catch(() => msg("请长按复制"));
    return;
  }
  try {
    await db.open();
    Object.assign(settings, await db.read("prefs"));
    broken = await db.read("main");
    if (broken !== undefined) {
      s = parse(broken);
      exists = true;
      broken = undefined;
      seed = season(s.d) * 4;
    }
  } catch (e) {
    fault = "无法读档 · " + (e as Error).message;
    await recovery().catch(() => {});
  }
  render();
}
start();
function village(p: string, i: number): string {
  const { d, bag, fixed, jobs, love } = s,
    q = season(d),
    crops = shelf(d);
  const tabs = (a: string[]) =>
    '<div class="tabs">' + a.map((x) => link(x)).join("") + "</div>";
  const marks = [
    s.donated.every(Boolean),
    s.book.every(Boolean),
    love.every((v) => v === 30),
  ];
  switch (p) {
    case "农舍":
      return (
        "<h3>" +
        esc(s.farm) +
        "</h3>" +
        tabs([
          "村民",
          "修复册",
          "相册",
          "装饰",
          "纪念册",
          "营造",
          "加工坊",
          "个性化",
          "信箱",
        ])
      );
    case "猫":
      return row(
        gift.cat,
        "",
        [
          "三日有雨，记得播种。",
          "凉亭能换一张委托。",
          "晒场每天有两份饲料。",
          "暖灯可以在农舍点亮。",
        ][q],
      );
    case "个性化":
      return (
        ["称呼", "农场名", "长桌赠言"]
          .map(
            (t, k) =>
              '<label class="row">' +
              t +
              '<input maxlength="' +
              (k === 2 ? 80 : 14) +
              '" id="name' +
              k +
              '" value="' +
              esc([s.name, s.farm, s.end][k]) +
              '"></label>',
          )
          .join("") +
        b(
          "保存",
          () =>
            act(
              "rename",
              0,
              1,
              JSON.stringify(
                [0, 1, 2].map(
                  (k) =>
                    ($("name" + k) as HTMLInputElement).value.trim() ||
                    [gift.name, gift.farm, gift.end][k],
                ),
              ),
              back,
            ),
          "ok full",
        )
      );
    case "营造":
      return (
        "<h3>现有 " +
        money(s.gold) +
        "</h3>" +
        builds
          .map((t, k) => {
            const cost = costs[k][tier(s, k)];
            return row(
              t,
              cost
                ? b(money(cost), () =>
                    ask(
                      t +
                        "花费 " +
                        cost +
                        " 金，剩余 " +
                        (s.gold - cost) +
                        " 金。",
                      () => act("build", k),
                    ),
                  )
                : "已满级",
              [
                "每次增加六格，解锁分区浇水",
                "增加一个工位",
                "每天吃一份饲料",
                "每天吃两份饲料",
                "每喂两天产一份羊毛",
              ][k],
            );
          })
          .join("")
      );
    case "加工坊":
      return (
        jobs
          .map((j, k) =>
            row(
              "工位 " + (k + 1),
              j
                ? j.due <= d
                  ? b("领取", () => act("get", k))
                  : date(j.due) + " 取"
                : link("配方", k, "投料"),
              j ? names[j.item] : "空闲",
            ),
          )
          .join("") +
        link(
          "营造",
          0,
          jobs.length ? "增加工位" : "建造加工坊 · 180 金",
          "full",
        )
      );
    case "配方":
      return goods
        .map((k) =>
          row(
            names[k] + " · " + money(price[k]),
            b("制作", () =>
              k === 26
                ? go("选菜", i)
                : ask("投入 " + list(recipes[k - 19]) + "？", () =>
                    act("craft", i, k, "", back),
                  ),
            ),
            (k === 26 ? "快熟菜 ×2 和鸡蛋" : list(recipes[k - 19])) +
              " · " +
              ([24, 25].includes(k) ? 2 : 1) +
              " 天",
          ),
        )
        .join("");
    case "选菜":
      return (
        choice
          .map(
            (v, l) =>
              "<p>第 " +
              (l + 1) +
              ' 份</p><div class="tabs">' +
              quick
                .map((k) =>
                  b(
                    names[k] + " " + bag[k],
                    () => {
                      choice[l] = k;
                      render();
                    },
                    v === k ? "ok" : "",
                  ),
                )
                .join("") +
              "</div>",
          )
          .join("") +
        b(
          "投入 " + list([...choice, 16]),
          () =>
            act("craft", i, 26, choice.join(","), () => {
              stack.splice(-2);
            }),
          "full ok",
        )
      );
    case "修复册":
      return (
        (d === 2 && !fixed[0]
          ? row(
              "全卖可得 " +
                bag.slice(0, 27).reduce((v, n, k) => v + n * price[k], 0) +
                " 金",
              link("出售"),
              bag[1] >= 2 && bag[16] >= 2
                ? "留两枚蛋、两份土豆修桥，萝卜可卖 " +
                    (bag[0] * 12 + (bag[0] ? 6 : 0)) +
                    " 金（含小摊）。"
                : "先收完田地和圈舍，再比较卖货与修桥。",
            )
          : "") +
        projects
          .map((t, k) =>
            row(
              "春夏秋冬"[k] + " · " + t,
              fixed[k]
                ? "已修好"
                : d >= opens[k]
                  ? link("修复预览", k, "预览")
                  : date(opens[k]) + " 开放",
              [
                "每天一份当季菜卖 1.5 倍价",
                "每天免费换一张未接单",
                "次日起每天领两份饲料",
                "灯船入水，解锁暖灯",
              ][k],
            ),
          )
          .join("") +
        (fixed[0] ? link("桥头小摊") : "") +
        (fixed[2] ? b("领饲料", () => act("fodder")) : "") +
        link("纪念册")
      );
    case "修复预览":
      return (
        canvas(i) +
        "<p>" +
        projects[i] +
        " · " +
        money(fees[i]) +
        "</p>" +
        [0, 1]
          .map((k) => {
            const a = materials(s, i, k);
            return row(
              (k
                ? [
                    "快熟菜 ×4 和蛋",
                    "快熟菜 ×8",
                    "快熟菜 ×8 和蛋卷",
                    "蛋 ×6 和成品 ×2",
                  ]
                : [
                    "土豆 ×2 和蛋",
                    "番茄 ×4",
                    "红薯 ×4 和蛋卷",
                    "奶 ×2 和成品 ×2",
                  ])[i],
              b("修复", () =>
                ask("提交 " + list(a) + " 和 " + money(fees[i]) + "？", () =>
                  act("repair", i, k, "", back),
                ),
              ),
              list(a),
            );
          })
          .join("")
      );
    case "桥头小摊":
      return (
        (s.flags.includes("stall")
          ? "今天已售出一份。"
          : crops
              .map((k) =>
                row(
                  names[k] + " ×" + bag[k],
                  b("卖 " + Math.floor(price[k] * 1.5) + " 金", () =>
                    act("stall", k),
                  ),
                ),
              )
              .join("")) + link("村民", 0, "摆渡人阿沅")
      );
    default:
      return story(p, i, marks);
  }
}
function portrait(i: number) {
  return (
    '<svg viewBox="0 0 20 20" style="width:38px;height:38px"><path fill="' +
    ["#4d8998", "#c76440", "#506490"][i] +
    '" d="M2 20v-4h3v-2h10v2h3v4Z"/><path fill="' +
    ["#3c3135", "#aaa49b", "#57372c"][i] +
    '" d="M2 13V5h2V3h4V1h6v2h2v2h2v9H2Z"/><path fill="#ffce99" d="M4 8h5V6h2v2h5v5h-2v2H6v-2H4Z"/><path stroke="#563632" stroke-width="2" d="M7 9v2m6-2v2"/><path stroke="#d37150" d="M9 13h2"/></svg>'
  );
}
function story(p: string, i: number, marks: boolean[]) {
  const { d, bag, love, album } = s,
    q = season(d),
    veg = shelf(d);
  const friends = people.map((t, k) => (love[k] >= 5 ? t : "")).filter(Boolean);
  switch (p) {
    case "村民":
      return people
        .map((t, k) =>
          row(
            portrait(k) + " " + t + " " + love[k] + "/30",
            link("溪边闲谈", k, "拜访"),
            ["摆渡人", "早茶摊主", "乡邮员"][k] +
              " · 喜欢" +
              likes[k].map((id) => names[id]).join("、"),
          ),
        )
        .join("");
    case "溪边闲谈":
      return (
        row(
          portrait(i) + " " + people[i] + " · " + love[i] + "/30",
          b(s.flags.includes("chat" + i) ? "聊过了" : "聊天", () =>
            act("chat", i),
          ) + link("送礼", i),
          s.flags.includes("chat" + i) ? words[i][q] : "今天过得好吗？",
        ) +
        [5, 15, 30]
          .map((v, k) =>
            love[i] >= v
              ? row("短笺 · " + v, "", words[i][k + 4])
              : "<p>好感 " + v + " 时收到短笺</p>",
          )
          .join("")
      );
    case "送礼":
      return s.flags.includes("give" + i)
        ? "今天收到礼物啦。"
        : bag
            .slice(0, 27)
            .map((v, k) =>
              v
                ? row(
                    names[k] + " ×" + v,
                    b("送出 +" + (likes[i].includes(k) ? 3 : 1), () =>
                      ask("送一份" + names[k] + "给" + people[i] + "？", () =>
                        act("give", i, k, "", back),
                      ),
                    ),
                  )
                : "",
            )
            .join("") || "带一份农货来吧。";
    case "四季小集":
      return (
        "<h3>当季作物换" +
        souvenir[q] +
        "</h3>" +
        (s.souvenirs[q]
          ? "已经收藏啦"
          : veg
              .map((k) =>
                row(
                  names[k] + " ×" + bag[k],
                  b("交换", () => act("fair", k)),
                ),
              )
              .join(""))
      );
    case "纪念册":
      return (
        row(
          "小集纪念物",
          "",
          souvenir.map((x, k) => (s.souvenirs[k] ? x : "未得")).join(" · "),
        ) +
        ["八味工坊", "四季丰收", "溪边知己"]
          .map((t, k) =>
            row(
              t,
              marks[k] ? "已获章" : "进行中",
              [
                s.donated.filter(Boolean).length + "/8 种已捐赠",
                s.book.filter(Boolean).length + "/16 种已收获",
                love.filter((v) => v === 30).length + "/3 位满好感",
              ][k],
            ),
          )
          .join("") +
        goods
          .map((k) =>
            row(
              names[k] + " ×" + bag[k],
              s.donated[k - 19]
                ? "已捐赠"
                : b("捐赠", () =>
                    ask("捐赠一份" + names[k] + "？", () => act("donate", k)),
                  ),
            ),
          )
          .join("")
      );
    case "装饰":
      return ["蓝信箱", "暖灯", "星光桥灯"]
        .map((t, k) =>
          row(
            t,
            [love[2] >= 15, s.fixed[3], marks.every(Boolean)][k]
              ? b(s.decor[k] ? "收起" : "点亮", () => act("decor", k))
              : ["小砚好感 15", "修好码头", "集齐三枚章"][k],
          ),
        )
        .join("");
    case "相册":
      return (
        album
          .map((x, k) =>
            x.startsWith("长桌")
              ? link("溪边长桌", 0, esc(x), "full")
              : canvas(-2 - "春夏秋冬".indexOf(x[0])) + row(esc(x)),
          )
          .join("") || "第一年每季最后一次收工，寄一张明信片给未来的你。"
      );
    case "溪边长桌":
      return (
        canvas() +
        '<div class="letter">' +
        esc(
          album.find((x) => x.startsWith("长桌"))?.split(" · ")[1] || s.farm,
        ) +
        "的灯船出发了。" +
        (friends.length
          ? friends.join("、") + "为你摆好碗筷。"
          : "邻居们一齐举起竹灯。") +
        "<br>" +
        esc(s.end) +
        "</div>" +
        b("收进相册 · 继续经营", close, "full ok")
      );
    default:
      return "";
  }
}
