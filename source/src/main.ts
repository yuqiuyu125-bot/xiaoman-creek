import { loadRole, pin, holdPoint } from "./roles.ts";
import { readImage, readSprite } from "./image.ts";
const showcase =
  location.protocol === "file:" ||
  new URLSearchParams(location.search).has("cast");
const trial =
  showcase ||
  location.protocol === "file:" ||
  new URLSearchParams(location.search).has("lan");
import { looks, owned } from "./looks.ts";
import { paintHero, type Pose } from "./hero.ts";
import { village as mountVillage } from "./village.ts";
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
let chosen = 0,
  direction = 0,
  demo = 0,
  animFrame = 0;
let farmPose: Pose = "idle",
  farmStart = 0,
  move: Pose = "idle",
  moveStart = 0;
const demos = ["待机", "行走", "农作", "钓鱼", "战斗"];
const poses: Pose[][] = [
  ["idle"],
  ["walk"],
  ["plant", "water", "pick"],
  ["cast", "fish", "reel"],
  ["strike", "guard", "light"],
];
const reduceMotion = () =>
  s.slow || matchMedia("(prefers-reduced-motion:reduce)").matches;
function animate(fn: (t: number) => void) {
  const calm = reduceMotion();
  fn(0);
  if (calm) return;
  let last = 0;
  const loop = (time: number) => {
    if (!document.hidden && time - last > 36) {
      last = time;
      fn(time / 1000);
    }
    animFrame = requestAnimationFrame(loop);
  };
  animFrame = requestAnimationFrame(loop);
}
function wardrobe() {
  const look = looks[chosen],
    have = owned(s.unlocks, chosen),
    active = chosen === (s.look ?? 0),
    short = look.cost - s.gold;
  const rotate = (n: number) => {
    direction = (direction + n + 8) % 8;
    render();
  };
  const apply = () => {
    const id = chosen;
    if (have) act("outfit", id);
    else
      ask(
        "花 " +
          look.cost +
          " 金解锁并换上「" +
          look.name +
          " · " +
          look.title +
          "」？<br>解锁后剩余 " +
          (s.gold - look.cost) +
          " 金，可随时免费换回。",
        () => act("outfit", id, 1, "buy"),
      );
  };
  return (
    '<div class="closet" style="--tint:' +
    look.tint +
    '"><div class="mirror">' +
    '<span class="balance">' +
    icon("金") +
    s.gold +
    "</span>" +
    b("‹", () => rotate(-1), "spin", 'aria-label="左转"') +
    '<canvas id="model" data-look="' +
    chosen +
    '" width="480" height="375" aria-label="' +
    look.name +
    '动作预览"></canvas>' +
    b("›", () => rotate(1), "spin", 'aria-label="右转"') +
    "<b>" +
    look.name +
    " · " +
    look.title +
    '</b></div><div class="demos">' +
    demos
      .map((t, j) =>
        b(
          t,
          () => {
            demo = j;
            render();
          },
          j === demo ? "ok" : "",
          'aria-pressed="' + (demo === j) + '"',
        ),
      )
      .join("") +
    '</div><div class="rack">' +
    (trial && !showcase ? looks.slice(0, 2) : looks)
      .map((v, j) => {
        const current = j === (s.look ?? 0),
          has = owned(s.unlocks, j);
        return b(
          '<canvas data-skin="' +
            j +
            '" width="144" height="126"></canvas><span>' +
            v.title +
            "</span><small>" +
            (current ? "已穿戴" : has ? "已拥有" : v.cost + " 金") +
            "</small>",
          () => {
            chosen = j;
            render();
          },
          chosen === j ? "previewing" : "",
          'aria-pressed="' + (chosen === j) + '" style="--dye:' + v.tint + '"',
        );
      })
      .join("") +
    (trial && !showcase
      ? "</div>"
      : '<div class="collection"><b>' +
        looks.filter((_, j) => owned(s.unlocks, j)).length +
        " / " +
        looks.length +
        "</b><span>已收集</span></div></div>") +
    b(
      active
        ? "正在穿戴"
        : have
          ? "换上 · " + look.title
          : short > 0
            ? "还差 " + short + " 金"
            : look.cost + " 金 · 解锁并换上",
      apply,
      "full ok",
      active || (!have && short > 0) ? "disabled" : "",
    ) +
    "</div>"
  );
}
let thumbs: Promise<HTMLImageElement> | undefined;
async function thumbnail(c: HTMLCanvasElement, id: number) {
  const g = c.getContext("2d")!;
  if (!id) {
    paintHero(g, 72, 122, 0, 0, 0, "idle", 0, 1.43);
    return;
  }
  const pending = (thumbs ??= readSprite("./closet.webp", "./closet.png"));
  try {
    const img = await pending;
    if (!c.isConnected) return;
    g.drawImage(
      img,
      ((id - 1) % 5) * 128,
      Math.floor((id - 1) / 5) * 128,
      128,
      128,
      9,
      0,
      126,
      126,
    );
  } catch {
    if (thumbs === pending) thumbs = undefined;
    if (c.isConnected) paintHero(g, 72, 122, id, 0, 0, "idle", 0, 1.25);
  }
}
async function showModel(c: HTMLCanvasElement) {
  const use = document.querySelector<HTMLButtonElement>(".closet .full")!;
  const disabled = use.disabled;
  use.disabled = true;
  c.dataset.status = "loading";
  const status = c.parentElement!.querySelector("b")!;
  const label = status.textContent;
  const timer = setTimeout(() => {
    if (c.isConnected) status.textContent = "正在加载 · " + looks[chosen].name;
  }, 200);
  const loaded = await loadRole(chosen).then(
    () => true,
    () => false,
  );
  clearTimeout(timer);
  if (!c.isConnected) return;
  use.disabled = disabled;
  status.textContent = loaded ? label : label + " · 简版（点角色重试）";
  c.dataset.status = loaded ? "ready" : "fallback";
  const p = c.getContext("2d")!,
    start = performance.now() / 1000;
  const list = poses[demo];
  {
    c.width = 460;
    c.height = 466;
  }
  animate((t) => {
    const f = t ? Math.max(0, t - start) / 1.12 : 0.48;
    const pose = list[Math.floor(f) % list.length];
    p.clearRect(0, 0, c.width, c.height);
    {
      const action = demo > 1,
        mirror = direction > 4 ? -1 : 1;
      const offset =
        chosen !== 1 ? 0 : action ? -12 : direction === 0 ? 22 : 32;
      paintHero(
        p,
        230 + mirror * offset,
        426,
        chosen,
        direction,
        t,
        pose,
        f % 1,
        action
          ? 3.78
          : chosen === 1 || chosen === 9 || chosen === 10 || chosen === 0
            ? 4.81
            : 4.45,
      );
    }
  });
}
function swing(action: Pose) {
  move = action;
  moveStart = performance.now();
}

function go(name: string, i = 0) {
  msg("");
  if (name === "信箱" && s.d === 1 && !s.read.includes("信1")) {
    act("read", 0, 1, "信1", () => go("信箱"));
    return;
  }
  if (name === page() && name !== "确认") return;
  if (
    ["种子", "农货", "成品"].includes(name) &&
    ["种子", "农货", "成品"].includes(page())
  )
    stack.pop();
  if (name === "角色衣橱") {
    chosen = s.look ?? 0;
    direction = 0;
    demo = 0;
  }
  if (name === "交易") {
    draft = "0";
    free = false;
  }
  stack.push({ page: name, i, y: 0 });
  render();
  fx(name === "信箱" ? "paper" : "tap");
  if (name === "圈舍") animalSound(0);
  if (name === "农舍" && season(s.d) === 3) fx("step", 1);
}
function back() {
  if (page() === "溪边漫步") resetTrip();
  stack.pop();
  render();
}
function close() {
  resetTrip();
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
        : page() === "溪边漫步" && mode === "fight"
          ? 6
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
    if (act === "import" && next.look)
      await loadRole(next.look).catch(() => {});
    s = await db.save(exists ? s : undefined, next, act, broken);
  } catch (e) {
    fault = (e as Error).message;
    retry = () => commit(next, act, done);
    busy = false;
    if (page() !== "保存异常") go("保存异常");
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
    resetTrip();
    px = 45;
    py = 58;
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
  farmStart = 0;
  if (["plant", "water", "irrigate", "basket", "pick"].includes(act)) {
    farmPose =
      act === "basket" ? "pick" : act === "irrigate" ? "water" : (act as Pose);
    farmStart = performance.now();
  }
  done?.();
  render();
  if (["pick", "basket"].includes(act) && !s.slow)
    document.querySelector("nav button:nth-child(4)")?.classList.add("bounce");
  if (
    act === "creek" ||
    act === "chat" ||
    page() === "溪边长桌" ||
    act === "read"
  ) {
    msg("");
    return;
  }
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
    const next = applyAction(s, a, i, n, x);
    if (JSON.stringify(next) === JSON.stringify(s))
      return msg(a === "basket" ? "暂无可收" : "暂无变化");
    return commit(next, a, done);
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
        close();
      } else go(target);
    },
    "task",
  );
}
let classic = new URLSearchParams(location.search).has("classic"),
  stopVillage = () => {};
function toggleView() {
  classic = !classic;
  close();
}
function home() {
  const hot = (label: string, fn: () => unknown, ic: string) =>
    b(icon(ic) + label, fn);
  return (
    '<main class="village"><div class="vista"><canvas id="valley" width="470" height="835" aria-label="点石板路行走，点屋门、石桥或码头前往互动"></canvas>' +
    Array.from({ length: 6 }, (_, i) => {
      const k = zone * 6 + i,
        p = s.plots[k];
      return b(
        "",
        () => plot(k),
        "soil",
        'data-plot="' +
          k +
          '" aria-label="田 ' +
          (k + 1) +
          " " +
          (p
            ? names[p.id] + (ready(p) ? " 可收" : p.wet ? " 湿" : " 待浇")
            : "播种") +
          '" style="left:' +
          (1.5 + (i % 3) * 18.35) +
          "%;top:" +
          (65.4 + Math.floor(i / 3) * 6.95) +
          '%"',
      );
    }).join("") +
    '</div><div class="skybar">' +
    hot(date(s.d), () => go("日历"), weather(s.d)) +
    hot(String(s.gold), () => go("账本"), "金") +
    b(icon("设置"), () => go("设置"), "", 'aria-label="设置"') +
    '</div><div class="vlinks">' +
    hot("村务", () => go("村务"), "农场") +
    hot("溪边", () => go("溪边漫步"), "提篮") +
    b(
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3Q12 10 16 3L23 8L20 13L17 11V21H7V11L4 13L1 8Z"/></svg>衣橱',
      () => go("角色衣橱"),
    ) +
    (s.plots.length > 6
      ? b(zone + 1 + "区 ↻", () => {
          zone = (zone + 1) % (s.plots.length / 6);
          render();
        })
      : "") +
    '</div><div class="quick">' +
    b(
      icon("播种") + "种袋",
      () => {
        tool = "播种";
        go("种袋");
      },
      tool === "播种" ? "selected" : "",
    ) +
    b(
      icon("浇水") + "浇水",
      () => {
        tool = "浇水";
        render();
        msg("点作物浇水");
      },
      tool === "浇水" ? "selected" : "",
    ) +
    hot("收本区", () => act("basket", zone), "采收") +
    hot("集市", () => go("集市"), "集市") +
    hot("背包", () => go("背包"), "背包") +
    hot("收工", () => go("收工"), "收工") +
    "</div></main>"
  );
}
function villagePanel() {
  return (
    task() +
    '<div class="tripgrid">' +
    [
      "农舍",
      "订单",
      "圈舍",
      "信箱",
      "修复册",
      "村民",
      "加工坊",
      "溪边漫步",
      "营造",
      "相册",
    ]
      .map((t) => link(t))
      .join("") +
    (s.plots.length > 6 ? b("浇本区", () => act("irrigate", zone)) : "") +
    b("经典农场", toggleView) +
    "</div><small>点路行走，点农舍、猫、桥、村民或码头自动走近。点田块直接操作。金点可收，白点待浇，蓝点已湿。键盘可用方向键。</small>"
  );
}
function farm() {
  if (!classic) return home();
  const d = s.d,
    area = (title: string, x: number, y: number, target = title) =>
      b(
        "<span>" + title + "</span>",
        () =>
          target === "信箱" && s.d === 1 && !s.read.includes("信1")
            ? act("read", 0, 1, "信1", () => go(target))
            : go(target),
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
    area("溪边", 69, 86, "溪边漫步") +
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
  pin(s.look ?? 0);
  root.classList.toggle("lanTrial", trial && !showcase);
  document.title = showcase
    ? "小满溪 · 全角色试玩"
    : trial
      ? "小满溪 · 澜音试玩"
      : gift.title;
  const y = document.querySelector("main")?.scrollTop ?? scroll;
  const body = document.querySelector(".body") as HTMLElement;
  if (body && stack[Number(body.dataset.index)]?.page === body.dataset.page)
    stack[Number(body.dataset.index)].y = body.scrollTop;
  callbacks = [];
  const top = stack.at(-1);
  let html = started
    ? farm()
    : '<div class="start">' +
      '<div class="cover"></div>' +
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
        ? "<p>" +
          esc(fault) +
          "</p>" +
          b("恢复备份", recovery) +
          b("重新打开", () => location.reload())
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
  cancelAnimationFrame(animFrame);
  stopVillage();
  sceneMotion();
  root.innerHTML = html;
  const main = document.querySelector("main");
  if (top) {
    for (const el of Array.from(root.children))
      if (!el.matches(".shade")) (el as HTMLElement).inert = true;
    const dialog = root.querySelector<HTMLElement>(".sheet")!;
    dialog.setAttribute("aria-modal", "true");
    dialog.querySelector("button")?.focus({ preventScroll: true });
  }
  if (main) main.scrollTop = y;
  if (top) document.querySelector(".body")!.scrollTop = top.y;
  document.querySelectorAll<HTMLCanvasElement>("canvas").forEach((c) => {
    if (c.id === "valley") {
      stopVillage = mountVillage(
        c,
        s,
        zone,
        !!top,
        (id) => go(id),
        farmPose,
        farmStart,
      );
      return;
    }
    if (c.id === "model") return showModel(c);
    if (c.dataset.skin !== undefined)
      return thumbnail(c, Number(c.dataset.skin));
    if (c.closest("#tripmap")) return;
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
  if (page() === "溪边漫步") wire();
  if (page() === "交易") quote();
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
  if (a && a.dataset.id !== undefined) callbacks[Number(a.dataset.id)]?.();
};

let draft = "0",
  free = false,
  quote = () => {};
document.addEventListener("keydown", (e) => {
  if (page() && !busy && e.key === "Escape") back();
});
function trade(i: number) {
  const buy = i >= 27,
    price1 = price[i],
    stock = s.bag[i],
    keep = buy ? 0 : reserve(s, i);
  const limit = () =>
    Math.min(
      1e8,
      buy
        ? Math.min(1e9 - stock, Math.floor(s.gold / price1))
        : Math.min(
            Math.floor((1e9 - s.gold) / price1),
            Math.max(0, stock - (free ? 0 : keep)),
          ),
    );
  const amount = () => (/^\d+$/.test(draft) ? Number(draft) : NaN);
  function change(n: number) {
    draft = String(Math.min(limit(), Math.max(0, n)));
    ($("amount") as HTMLInputElement).value = draft;
    quote();
  }
  quote = () => {
    const n = amount(),
      max = limit(),
      ok = n > 0 && n <= max;
    $("bounds").textContent =
      "最多 " +
      max +
      " 份 · " +
      (buy ? "余额 " + s.gold + " 金" : "持有 " + stock + " · 预留 " + keep);
    $("notice").textContent = !max
      ? buy
        ? "余额或容量不足"
        : "暂无可售，检查库存与预留"
      : n === max
        ? "已达" +
          (buy
            ? "购买上限 · 余额限制"
            : "可售上限 · " +
              (!free && keep ? "已留 " + keep + " 份" : "库存限制"))
        : n > max
          ? "超过上限，请点最大"
          : !Number.isInteger(n)
            ? "请输入整数"
            : "点加量键可连续累加";
    $("quote").textContent = ok
      ? (buy ? "支出 " : "收入 ") +
        price1 * n +
        " 金 · 余 " +
        (s.gold + (buy ? -1 : 1) * price1 * n) +
        " 金 · 库存 " +
        (stock + (buy ? 1 : -1) * n)
      : "请选择数量";
    ($("deal") as HTMLButtonElement).disabled = !ok;
    document
      .querySelectorAll<HTMLButtonElement>(".increments button")
      .forEach((x) => (x.disabled = !max));
  };
  return (
    "<h3>" +
    names[i] +
    " · 每份 " +
    price1 +
    " 金</h3>" +
    (buy
      ? "已有 " +
        stock +
        " 份 · " +
        (i === 43
          ? "喂养"
          : days(i - 27) + " 天成熟 · 收成 " + price[i - 27] + " 金")
      : "") +
    '<p id="bounds"></p><div class="increments">' +
    [5, 10, 50]
      .map((k) => b("+" + k, () => change((amount() || 0) + k)))
      .join("") +
    b("最大", () => change(limit())) +
    '</div><div class="counter">' +
    b("−", () => change((amount() || 0) - 1)) +
    '<input aria-label="数量" inputmode="numeric" maxlength="10" id="amount" value="' +
    esc(draft) +
    '">' +
    b("+", () => change((amount() || 0) + 1)) +
    b("清零", () => change(0)) +
    "</div>" +
    (keep
      ? b(free ? "恢复预留" : "动用预留", () => {
          free = !free;
          change(amount() || 0);
          render();
        })
      : "") +
    '<div role="status" id="notice"></div><p id="quote"></p>' +
    b(
      buy ? "买入" : "出售",
      () => {
        const n = amount();
        if (!(n > 0 && n <= limit())) return;
        const run = () => act(buy ? "buy" : "sell", i, n, "", back);
        if (stock - n < keep && !buy)
          ask("预留将缺 " + (keep - stock + n) + " 份，仍出售？", run);
        else run();
      },
      "full ok",
      'id="deal"',
    )
  );
}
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
    msg("存储不可用，请在普通浏览器窗口重试");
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
    case "溪边漫步":
      return shore();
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
    case "交易":
      return trade(i);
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
          .map((k) =>
            row(
              item(k),
              k >= 27 && k < 43 && !crops.includes(k - 27)
                ? "过季留种"
                : link("交易", k, k >= 27 ? "买入" : "出售"),
            ),
          )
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
    case "村务":
      return villagePanel();
    case "角色衣橱":
      return wardrobe();
    case "设置":
      return (
        link("角色衣橱", 0, "角色衣橱", "full") +
        b(classic ? "回到村庄" : "经典农场", toggleView, "full") +
        (AudioEngine ? "" : "<p>当前浏览器不支持 Web Audio，可静音继续。</p>") +
        b(settings.mute ? "开启声音" : "总静音", () => {
          settings.mute = !settings.mute;
          enable();
          db.prefs(settings);
          render();
        }) +
        " " +
        (settings.mute
          ? ""
          : b("恢复声音", () => {
              enable();
              music();
              fx();
            })) +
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
    draft = a.value;
    quote();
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
function watchBackground() {
  const mobile = matchMedia("(max-width:760px),(pointer:coarse)");
  const checked = new Set<string>();
  const check = () => {
    const file = mobile.matches ? "mobile" : "village";
    if (checked.has(file)) return;
    checked.add(file);
    const src = mobile.matches ? "./mobile.webp" : "./village.webp";
    void readImage(src).catch(() => root.classList.add(file + "-fallback"));
  };
  window.addEventListener("resize", check);
  check();
}
async function start() {
  if (trial)
    root.innerHTML =
      '<div class="start"><h2>小满溪 · 角色试玩</h2><p>正在准备溪边的茶点…</p></div>';

  if (/MicroMessenger/i.test(navigator.userAgent)) {
    root.innerHTML =
      "<p>请在系统浏览器打开</p><textarea readonly>" +
      esc(location.href) +
      "</textarea><button>复制网址</button>";
    root.querySelector("button")!.onclick = () =>
      navigator.clipboard
        .writeText(location.href)
        .catch(() => msg("请长按复制"));
    return;
  }
  watchBackground();
  try {
    await db.open(
      showcase
        ? "xiaoman-cast-preview"
        : trial
          ? "xiaoman-lan-preview-v1"
          : "xiaoman-creek",
    );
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
  if (trial && !fault) {
    if (!exists) {
      let farm = initial();
      for (let i = 0; i < 3; i++) farm = applyAction(farm, "sleep", farm.d);
      farm.look = showcase ? 7 : 1;
      if (showcase) farm.unlocks = looks.map((_, i) => i);
      farm.guide = false;
      try {
        s = await db.save(undefined, farm, "new");
        exists = true;
      } catch {
        fault = "无法建立试玩存档，请刷新重试";
      }
    }
    if (!fault) {
      started = true;
      settings.mute = true;
    }
  }
  if (s.look) {
    const costumeReady = loadRole(s.look).then(
      () => true,
      () => false,
    );
    if (trial && !(await costumeReady)) {
      root.innerHTML =
        '<div class="start"><p>角色资源加载失败，请刷新重试。</p></div>';
      return;
    }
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
          "角色衣橱",
          "溪边漫步",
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
      return (
        link("溪边漫步", 0, "米糕领路 · 去溪边", "full ok") +
        row(
          gift.cat,
          "",
          s.d === 1
            ? "明天一起去看水里的鱼。"
            : "水花大时要松线，竹林里记得先护身。",
        )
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
          s.flags.includes("chat" + i)
            ? [
                words[i][q],
                [
                  "看那串水泡，鱼在桥洞里乘凉。",
                  "今天的茶里添了一点桂花蜜。",
                  "你家的米糕又跟着我送信啦。",
                ][i],
                [
                  "竹林的灯又亮了。挡住撞击就能点灯。",
                  "钓鱼累了，过来喝碗甜汤。",
                  "给你画了一张小鱼邮票，猜猜是哪条？",
                ][i],
              ][(d - 1) % 3]
            : "今天过得好吗？",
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
          album
            .find((x) => x.startsWith("长桌"))
            ?.split(" · ")
            .slice(1, -2)
            .join(" · ") || s.farm,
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

let mode = "walk",
  spot = 0,
  turn = 0,
  hp = 5,
  foe = 7,
  lit = false,
  risk = 0,
  progress = 0,
  held = false,
  pattern = "",
  info = "",
  clock = 0,
  manual = true,
  px = 45,
  py = 58,
  paused = false;
function resetTrip() {
  move = "idle";
  clearTimeout(clock);
  mode = "walk";
  held = false;
  paused = false;
  info = "";
}
function tripTimer(ms: number, fn: () => void) {
  if (document.hidden) {
    pauseTrip();
    return;
  }
  clearTimeout(clock);
  clock = window.setTimeout(() => {
    if (page() === "溪边漫步" && !paused) fn();
  }, ms);
}
function pauseTrip() {
  if (["wait", "bite", "reel"].includes(mode)) {
    clearTimeout(clock);
    paused = true;
    held = false;
    if (page() === "溪边漫步") render();
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseTrip();
});
window.addEventListener("blur", pauseTrip);
const species = ["白条", "鲫鱼", "桃花鱼", "青鱼", "鳜鱼", "灯尾鲤"],
  monsters = ["泥团", "灯影狸"],
  plans = [
    [3, 1, 0, 3, 0, 1],
    [0, 3, 1, 0, 3, 1],
  ];
const journal = () =>
  s.creek ?? {
    fish: Array(6).fill(0) as number[],
    wins: [0, 0],
    last: [0, 0, 0, 0],
    pity: [0, 0],
    marks: 0,
  };
function finish(text: string, win = false) {
  clearTimeout(clock);
  held = false;
  mode = "result";
  info = text;
  if (!win) {
    render();
    return;
  }
  const c = structuredClone(journal()),
    k = spot < 2 ? 0 : 2;
  if (c.last[spot] === s.d) {
    info += " · 练习完成";
    render();
    return;
  }
  if (!c.last.slice(k, k + 2).includes(s.d)) {
    c.marks++;
    info += " · 溪印 +1";
  }
  c.last[spot] = s.d;
  if (k) c.wins[spot - 2] ||= s.d;
  else {
    let x =
      Math.imul(s.seed ^ Math.imul(s.d, 71237) ^ (spot * 313), 1664525) >>> 0;
    let rare = c.pity[spot] >= 3 || x % 100 < (weather(s.d) === "晴" ? 10 : 20);
    const id = spot * 3 + (rare ? 2 : (x >>> 16) % 2);
    c.pity[spot] = rare ? 0 : c.pity[spot] + 1;
    info = species[id] + (c.fish[id] ? "又来啦" : " · 新鱼签") + " · " + info;
    c.fish[id] ||= s.d;
  }
  commit({ ...s, creek: c }, "creek");
}
function stage() {
  render();
  if (manual || paused) return;
  if (mode === "wait")
    tripTimer(1000 + Math.random() * 1300, () => {
      mode = "bite";
      fx("pour", 1);
      stage();
    });
  else if (mode === "bite")
    tripTimer(1800, () => finish("鱼游走了。漂沉下时点提竿。"));
  else if (mode === "reel") tripTimer(1350, () => beat(held));
}
function cast() {
  swing("cast");
  progress = risk = turn = 0;
  held = false;
  mode = "wait";
  info = "";
  pattern = journal().fish.some(Boolean)
    ? [..."缓缓缓缓冲冲"]
        .map((x) => ({ x, r: Math.random() }))
        .sort((a, b) => a.r - b.r)
        .map((v) => v.x)
        .join("")
    : "缓缓冲缓冲缓";
  fx("pour", 1);
  stage();
}
function beat(pull: boolean) {
  if (mode !== "reel" || paused) return;
  if (pull) swing("reel");
  if (!pull) risk = Math.max(0, risk - 1);
  else if (pattern[turn] === "冲") risk += 2;
  else progress++;
  turn++;
  if (risk >= 3) return finish("线绷得太紧了。冲刺时松手。");
  if (turn === 6)
    return finish(
      progress >= 3 ? "成功上岸" : "鱼跑了，缓游时多收线。",
      progress >= 3,
    );
  fx(pull ? "pick" : "tap");
  if (!manual) {
    $("beat").innerHTML = beatText();
    tripTimer(1350, () => beat(held));
  } else stage();
}
function fight(a: number) {
  const damage = plans[spot - 2][turn];
  if (a === 2 && !lit) return;
  swing((["strike", "guard", "light"] as const)[a]);
  const hit = a === 2 ? 3 : a === 0 && damage !== 1 ? 2 : 0;
  const loss = a === 1 || (a === 2 && damage === 1) ? 0 : damage;
  lit = a === 2 ? false : (a === 1 && damage > 0) || lit;
  foe -= hit;
  turn++;
  fx(a === 2 ? "coin" : a ? "step" : "pick");
  if (foe <= 0) return finish(monsters[spot - 2] + "钻回了竹林", true);
  hp -= loss;
  if (hp <= 0 || turn === 6)
    return finish("米糕领你回家了。护住撞击，再用灯破壳。");
  info = ["挥杖", "护身", "照影"][a] + " · 对手 −" + hit + "　你 −" + loss;
  render();
}
function begin(i: number) {
  swing("idle");
  paused = false;
  held = false;
  px = i < 2 ? 31 : 27;
  py = 82;
  spot = i;
  info = "";
  turn = 0;
  hp = 5;
  foe = i === 2 ? 7 : 9;
  lit = false;
  mode = i < 2 ? "fish" : "fight";
  render();
}
function wire() {
  const map = document.getElementById("tripmap");
  if (map && mode === "walk")
    map.onclick = (e) => {
      const box = map.getBoundingClientRect();
      // Follow the stone lane above the fence in this cropped view.
      px = Math.max(
        32,
        Math.min(57, (100 * (e.clientX - box.left)) / box.width),
      );
      py = 58 + Math.abs(px - 45) * 0.75;
      const h = $("walker");
      h.style.left = px + "%";
      h.style.top = py + "%";
      fx("step");
    };
  if (map) drawTrip(map);
  const pull = document.getElementById("pull");
  if (pull) {
    const hold = (v: boolean) => {
      if (v) swing("reel");
      held = v;
      pull.textContent = v ? "收线中 · 松开即放" : "按住收线";
    };
    pull.onpointerdown = (e) => {
      pull.setPointerCapture(e.pointerId);
      hold(true);
    };
    pull.onpointerup = pull.onlostpointercapture = () => hold(false);
    pull.onpointercancel = pauseTrip;
    pull.onkeydown = (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        hold(true);
      }
    };
    pull.onkeyup = () => hold(false);
  }
}

function beatText() {
  return (
    "<h3>第 " +
    (turn + 1) +
    " 拍 · " +
    (pattern[turn] === "冲" ? "冲刺！松线" : "缓游 · 收线") +
    "</h3>上岸 " +
    progress +
    "/3　张力 " +
    risk +
    "/3"
  );
}
function shore() {
  const c = journal(),
    walk = mode === "walk";
  const map =
    '<div id="tripmap" class="' +
    (s.slow ? "still" : "") +
    '">' +
    canvas() +
    '<span id="walker" style="left:' +
    px +
    "%;top:" +
    py +
    '%"><i></i></span>' +
    (mode === "fight"
      ? ""
      : walk
        ? '<div class="loot">' +
          ["♬", "✧", "▣"]
            .slice(0, [2, 5, 8].filter((x) => c.marks >= x).length)
            .join(" ") +
          "</div>"
        : mode === "bite"
          ? '<div class="float">！</div>'
          : "") +
    "</div>";
  let body = "";
  if (walk) {
    body =
      "<h3>溪印 " +
      c.marks +
      "　·　鱼签 " +
      c.fish.filter(Boolean).length +
      "/6</h3><small>点小路散步，或选一处去玩。每天两类活动各得一印。</small>" +
      creekNote(c) +
      '<div class="tripgrid">' +
      ["浅滩钓鱼", "深潭钓鱼", "挑战泥团", "挑战灯影狸"]
        .map((t, j) => {
          const need =
            j < 2
              ? s.d < 2
                ? "春二日起"
                : j === 1 && !s.fixed[0]
                  ? "修桥后"
                  : ""
              : s.d < 3
                ? "春三日起"
                : j === 3 && !c.wins[0]
                  ? "先胜泥团"
                  : "";
          return b(
            t +
              "<br><small>" +
              (need ||
                (c.last[j] === s.d
                  ? "今日已获 · 练习"
                  : j < 2
                    ? "借竿免费"
                    : "六回合护灯")) +
              "</small>",
            () => begin(j),
            "",
            need ? "disabled" : "",
          );
        })
        .join("") +
      "</div>" +
      b(
        "翻看溪边图鉴",
        () => {
          mode = "book";
          render();
        },
        "full",
      );
  } else if (mode === "book")
    body =
      "<h3>鱼签与竹林足迹</h3>" +
      [...species, ...monsters]
        .map((x, i) => {
          const day = [...c.fish, ...c.wins][i];
          return row(x, day ? "第 " + day + " 天" : "尚未遇见");
        })
        .join("") +
      "风铃 2 印 · 竹灯 5 印 · 相框 8 印";
  else if (mode === "fight") {
    const d = plans[spot - 2][turn];
    body =
      "<h3>" +
      monsters[spot - 2] +
      "　体力 " +
      foe +
      " · 第 " +
      (turn + 1) +
      "/6 回合</h3>下一招 · " +
      (d === 3 ? "撞击 −3" : d ? "缩壳 −1，免疫竹杖" : "蓄势 · 无伤害") +
      "<p>你的体力 " +
      hp +
      "/5　灯火 " +
      (lit ? "已亮" : "未亮") +
      "</p><div class=tripgrid>" +
      b("挥杖 −2", () => fight(0)) +
      b("护身点灯", () => fight(1)) +
      b("照影 −3", () => fight(2), "", lit ? "" : "disabled") +
      "</div><small>护住攻击点灯，照影可穿壳。六回合内获胜。</small><p>" +
      info +
      "</p>";
  } else if (mode === "result")
    body =
      "<h3>" +
      esc(info) +
      "</h3>" +
      b("再来一次", () => begin(spot), "full ok");
  else if (paused)
    body = b(
      "已暂停 · 继续",
      () => {
        paused = false;
        stage();
      },
      "full ok",
    );
  else if (mode === "fish")
    body =
      "<h3>" +
      (spot ? "深潭" : "浅滩") +
      " · 六拍钓鱼</h3>缓游收线，冲刺放线。六拍结束收满 3 格上岸，张力满 3 脱钩。" +
      b(
        "逐拍练习 · 同等奖励",
        () => {
          manual = true;
          cast();
        },
        "full ok",
      ) +
      b(
        "实时抛竿 · 按住收线",
        () => {
          manual = false;
          cast();
        },
        "full",
      );
  else if (mode === "wait")
    body = b(
      manual ? "等待鱼漂下沉" : "等水花，别急",
      () => {
        if (manual) {
          mode = "bite";
          stage();
        }
      },
      "full",
    );
  else if (mode === "bite")
    body = b(
      "鱼漂沉了 · 提竿！",
      () => {
        held = false;
        swing("reel");
        mode = "reel";
        stage();
      },
      "full hot",
    );
  else
    body =
      '<div id="beat">' +
      beatText() +
      "</div>" +
      (manual
        ? '<div class="tripgrid">' +
          b("收线", () => beat(true), "ok") +
          b("放线", () => beat(false)) +
          "</div>"
        : '<button id="pull" class="full ok">按住收线</button>');
  return (
    map +
    '<div class="tripbody">' +
    body +
    (walk
      ? ""
      : b(
          "返回溪边",
          () => {
            resetTrip();
            render();
          },
          "full",
        )) +
    "</div>"
  );
}

function drawTrip(map: HTMLElement) {
  const c = map.querySelector("canvas")!,
    ctx = c.getContext("2d")!;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  ctx.clearRect(0, 0, c.width, c.height);
  map.dataset.view =
    mode === "fight" || (mode === "result" && spot >= 2)
      ? "battle"
      : mode === "walk" || mode === "book"
        ? "home"
        : "river";
  const ink = "#392c2a";
  function sprite(
    x: number,
    y: number,
    rows: string[],
    palette: string[],
    scale = 1,
  ) {
    rows.forEach((row, j) =>
      [...row].forEach((t, k) => {
        if (t !== ".")
          rect(x + k * scale, y + j * scale, scale, scale, palette[+t]);
      }),
    );
  }
  if (mode === "fight" || (mode === "result" && spot >= 2)) {
    rect(0, 0, 195, 120, "#192c4066");
    for (let j = 0; j < 18; j++) {
      const x = j < 9 ? j * 5 : 194 - (j - 9) * 5;
      const h = 75 + ((j * 23) % 40);
      rect(x, 0, 4, h, "#215147");
      rect(x, 0, 1, h, "#94c883");
      for (let k = j; k < h; k += 17) {
        rect(x - 1, k, 6, 2, "#193b36");
        rect(x - 4, k + 4, 5, 2, "#7fae67");
        rect(x - 7, k + 6, 4, 2, "#438750");
      }
    }
    rect(115, 91, 43, 4, "#21332d80");
    sprite(
      112,
      48,
      spot === 2
        ? [
            "......00..000...",
            "......0300330...",
            ".......03300....",
            ".....0000000....",
            "...0011111120...",
            "..014411111120..",
            ".01141111111120.",
            ".01100111100120.",
            "0111050111051120",
            "0111001111001120",
            "0116611001166120",
            ".02111111111120.",
            ".02222222222220.",
            "..000000000000..",
          ]
        : [
            ".00..........00.",
            ".010........010.",
            ".01200000000210.",
            ".01211111111210.",
            ".01111444411110.",
            "0111111441111110",
            "0122221441222210",
            "0125052442505210",
            "0110004444000110",
            ".01444400444410.",
            ".01444444444410.",
            "..012222222210..",
            "..022114411220..",
            "...0000000000...",
          ],
      [
        ink,
        spot === 2 ? "#b67b4c" : "#d87338",
        "#6c4134",
        "#8ace40",
        "#ffe2a4",
        "white",
        "#f58866",
      ],
      3,
    );
    for (let j = 0; j < 17; j++)
      rect(30 + j * 8, (j * 47) % 95, 2, 2, "#ffed87");
  }
  function fishingFrame(cast: number, pull: number, pose: Pose, f: number) {
    ctx.setTransform(3, 0, 0, 3, 0, 0);
    ctx.clearRect(0, 0, 195, 120);
    ctx.lineCap = "round";
    const endX = 145 - 34 * cast - 8 * pull,
      endY = 28 - 10 * cast - 6 * pull;
    const rod = new Path2D();
    const [hx, hy] = holdPoint(s.look ?? 0, pose, f);
    if (!!s.look) rod.moveTo(105.3 + hx * 0.72, 83 + hy * 0.72);
    else rod.moveTo(114, 72 - 3 * pull);
    rod.quadraticCurveTo(133 - 21 * cast, 25 - 8 * pull, endX, endY);
    ctx.strokeStyle = "#442922";
    ctx.lineWidth = 2.4;
    ctx.stroke(rod);
    ctx.strokeStyle = "#f5c67a";
    ctx.lineWidth = 0.9;
    ctx.stroke(rod);
    const y = mode === "bite" ? 55 : 49;
    ctx.strokeStyle = "#fff8df";
    ctx.lineWidth = 0.65;
    const thread = new Path2D();
    thread.moveTo(endX, endY);
    thread.quadraticCurveTo(152, 38 - 15 * cast, 166, y);
    ctx.stroke(thread);
    for (const r of [7, 11]) {
      ctx.beginPath();
      ctx.ellipse(166, y + 3, r, r * 0.31, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(166, y, 2.7, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ff5330";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = ink;
    ctx.stroke();
    rect(163.7, y - 1, 4.6, 1.8, "#fff4bd");
  }
  if (map.dataset.view === "river") {
    c.width = 585;
    c.height = 360;
  }
  const person = document.createElement("canvas");
  map.classList.toggle("lan", !!s.look);
  person.width = map.dataset.view === "battle" || !!s.look ? 244 : 152;
  person.height = 180;
  const p = person.getContext("2d")!;
  p.scale(2, 2);
  if (person.width === 244) p.translate(23, 0);
  const river = map.dataset.view === "river",
    battle = map.dataset.view === "battle";
  const drawPerson = (t: number) => {
    const f = (performance.now() - moveStart) / 620;
    const active =
      f < 1 &&
      t > 0 &&
      ((river && ["cast", "reel"].includes(move)) ||
        (battle && ["strike", "guard", "light"].includes(move)));
    const pose = active ? move : river ? (held ? "reel" : "fish") : "idle";
    if (river)
      fishingFrame(
        pose === "cast" ? 1 - f : 0,
        pose === "reel" ? Math.sin((active ? f : (t * 1.6) % 1) * Math.PI) : 0,
        pose,
        active ? f : held ? (t * 1.6) % 1 : 0,
      );
    p.clearRect(-23, 0, 122, 90);
    paintHero(
      p,
      38,
      87,
      s.look ?? 0,
      river || battle ? 1 : 0,
      t,
      pose,
      active ? f : held ? (t * 1.6) % 1 : 0,
      1,
      river,
    );
  };
  animate(drawPerson);
  $("walker").replaceChildren(person);
  if (s.look && reduceMotion())
    void loadRole(s.look).then(
      () => {
        if (person.isConnected) drawPerson(0);
      },
      () => {},
    );
}

function creekNote(c: ReturnType<typeof journal>) {
  const notes = [
    "米糕在河边伸了伸爪子。明早，来看看它在等什么吧。",
    "阿沅在岸边留了根竹竿。浮漂沉下去，再提竿。",
    "小砚把你的第一条鱼画在了信封上。等你再来，给它添个伴。",
    "竹林里有两排小脚印。米糕拦在你面前，叼来一盏竹灯。",
    "谷婆婆指着一片泥点子笑了。打赢泥团啦？再往里走走吧。",
    "灯影狸回窝了，留下半截烛芯。夜里，桥头又亮了一点。",
    "一阵风掠过，檐下的风铃响了。米糕竖起一只耳朵。",
  ];
  const n =
    s.d < 2
      ? 0
      : c.wins[1]
        ? 5
        : c.wins[0]
          ? 4
          : s.d >= 3 && !c.fish.some(Boolean)
            ? 3
            : !c.fish.some(Boolean)
              ? 1
              : c.marks >= 2
                ? 6
                : 2;
  return '<p class="note">' + notes[n] + "</p>";
}
