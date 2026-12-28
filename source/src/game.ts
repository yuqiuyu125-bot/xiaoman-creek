import { looks, owned } from "./looks.ts";
import { z } from "zod";
import {
  names,
  price,
  days,
  season,
  date,
  weather,
  recipes,
  quick,
  likes,
  opens,
  fees,
  costs,
  builds,
  gift,
  projects,
} from "./data.ts";
const num = z.number().int().nonnegative().max(1e9),
  flag = z.boolean(),
  str = z.string().max(80);
const order = z.object({
  id: str,
  who: num.max(2),
  items: num.max(26).array().min(1).max(6),
});
const plot = z
  .object({ id: num.max(15), age: num.max(4), wet: flag })
  .nullable();
const schema = z
  .object({
    schemaVersion: z.literal(2),
    farmId: str.min(1),
    look: num.max(looks.length - 1).optional(),
    unlocks: num
      .max(looks.length - 1)
      .array()
      .max(looks.length)
      .optional(),
    revision: num,
    d: num.min(1),
    seed: num,
    name: str,
    farm: str,
    end: str,
    gold: num,
    bag: num.array().length(44),
    plots: plot.array().refine((a) => [6, 12, 18].includes(a.length)),
    stock: num.array().length(3),
    animals: z
      .object({ kind: num.max(2), fed: flag, pet: flag, wool: num.max(1) })
      .array()
      .min(2)
      .max(8),
    jobs: z
      .object({ item: num.min(19).max(26), due: num })
      .nullable()
      .array()
      .max(2),
    orders: order.array().max(3),
    taken: order.array().max(2),
    love: num.max(30).array().length(3),
    fixed: num.array().length(4),
    book: flag.array().length(16),
    donated: flag.array().length(8),
    souvenirs: flag.array().length(4),
    flags: str.array().max(40),
    read: str.array().max(40),
    decor: flag.array().length(3),
    log: str.array().max(30),
    album: str.array().max(5),
    harvest: num,
    guide: flag,
    slow: flag,
    creek: z
      .object({
        fish: num.array().length(6),
        wins: num.array().length(2),
        last: num.array().length(4),
        pity: num.max(3).array().length(2),
        marks: num,
      })
      .optional(),
  })
  .refine(
    (s) =>
      (s.look === undefined || owned(s.unlocks, s.look)) &&
      s.plots.every((a) => !a || a.age <= days(a.id)) &&
      s.jobs.every((j) => !j || j.due <= s.d + 2) &&
      s.fixed.every((d, i) => !d || (d >= opens[i] && d <= s.d)) &&
      s.animals.filter((a) => !a.kind).length >= 2 &&
      [0, 1, 2].every(
        (i) => s.animals.filter((a) => a.kind === i).length <= [4, 2, 2][i],
      ) &&
      new Set([...s.orders, ...s.taken].map((o) => o.id)).size ===
        s.orders.length + s.taken.length,
  );
export type State = z.infer<typeof schema>;
export type Order = z.infer<typeof order>;
export function check(ok: unknown, msg = "操作已失效") {
  if (!ok) throw Error(msg);
}
export function parse(raw: any) {
  check(
    raw?.schemaVersion === 1 || raw?.schemaVersion === 2,
    raw?.schemaVersion > 2 ? "这是新版存档，请更新游戏" : "无效文件",
  );
  const s = schema.safeParse(
    raw.schemaVersion === 1
      ? { ...raw, schemaVersion: 2, slow: false, decor: [false, false, false] }
      : raw,
  );
  if (!s.success) throw Error("存档损坏或字段不完整");
  return s.data;
}
const animal = (kind: number) => ({ kind, fed: false, pet: false, wool: 0 });
export function initial(seed = Math.floor(Math.random() * 1e9)): State {
  const bag = names.map(() => 0);
  bag[27] = bag[43] = 4;
  return {
    schemaVersion: 2,
    revision: 0,
    farmId: crypto.randomUUID(),
    d: 1,
    seed,
    name: gift.name,
    farm: gift.farm,
    end: gift.end,
    gold: 60,
    bag,
    plots: [0, 1, -1, 1, 0, -1].map((id) =>
      id < 0 ? null : { id, age: 1, wet: false },
    ),
    animals: [animal(0), animal(0)],
    stock: [0, 0, 0],
    jobs: [],
    taken: [{ id: "first", who: 0, items: [0, 0] }],
    orders: [],
    love: [0, 0, 0],
    fixed: [0, 0, 0, 0],
    book: Array(16).fill(false),
    donated: Array(8).fill(false),
    souvenirs: Array(4).fill(false),
    flags: [],
    read: [],
    decor: [false, false, false],
    log: [],
    album: [],
    harvest: 0,
    guide: true,
    slow: false,
  };
}
export const ready = (p: State["plots"][number]) => !!p && p.age >= days(p.id);
export const shelf = (d: number) => [0, 1, 2, 3].map((x) => season(d) * 4 + x);
export const reward = (o: Order) =>
  Math.floor(
    (o.items.reduce((n, i) => n + price[i], 0) *
      (new Set(o.items).size > 1 ? 140 : 125)) /
      100,
  );
export const count = (a: number[], i: number) =>
  a.filter((x) => x === i).length;
export function offers(s: State, swap = 0) {
  const crops = shelf(s.d),
    pool = [...crops, ...new Set(s.animals.map((a) => 16 + a.kind))];
  const made = recipes
    .map((r, i) => (i === 7 || r.every((x) => pool.includes(x)) ? 19 + i : -1))
    .filter((i) => i >= 0);
  return [0, 1, 2].map((slot) => {
    let x =
      (s.seed ^ Math.imul(s.d, 71237) ^ (slot * 401) ^ (swap * 733)) >>> 0;
    const rand = (n: number) => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      return Math.floor((x * n) / 4294967296);
    };
    const pick = (a: number[]) => a[rand(a.length)],
      part = (i: number) => Array(1 + rand(3)).fill(i) as number[];
    const a = pick(pool.slice(1));
    const items =
      slot === 0
        ? part(crops[0])
        : slot === 1
          ? part(a)
          : s.jobs.length && made.length
            ? part(pick(made))
            : [...part(a), ...part(pick(pool.filter((i) => i !== a)))];
    return { id: [s.seed, s.d, slot, swap].join("-"), who: rand(3), items };
  });
}
export const tier = (s: State, i: number) =>
  i === 0
    ? s.plots.length / 6 - 1
    : i === 1
      ? s.jobs.length
      : s.animals.filter((a) => a.kind === i - 2).length - (i === 2 ? 2 : 0);
export function materials(s: State, i: number, alt = 0) {
  const pool = (ids: number[], n: number) =>
    ids.flatMap((k) => Array(Math.min(n, s.bag[k])).fill(k)).slice(0, n);
  const veg = (n: number) =>
    [...pool(quick, n), ...Array(n).fill(quick[season(s.d)])].slice(0, n);
  return [
    [...(alt ? veg(4) : [1, 1]), 16, 16],
    alt ? veg(8) : [5, 5, 5, 5],
    [...(alt ? veg(8) : [9, 9, 9, 9]), 23, 23],
    [
      ...Array(alt ? 6 : 2).fill(alt ? 16 : 17),
      ...pool([19, 20, 21, 22, 23, 24, 25, 26], 2),
    ],
  ][i] as number[];
}
export function reserve(s: State, id: number) {
  const i = s.fixed.findIndex((d, i) => !d && opens[i] <= s.d);
  return (
    count(
      s.taken.flatMap((o) => o.items),
      id,
    ) +
    (i < 0
      ? 0
      : count(
          materials(
            s,
            i,
            +(
              materials(s, i, 1).every(
                (k) => s.bag[k] >= count(materials(s, i, 1), k),
              ) &&
              !materials(s, i).every(
                (k) => s.bag[k] >= count(materials(s, i), k),
              )
            ),
          ),
          id,
        ))
  );
}
export function applyAction(
  old: State,
  act: string,
  i = 0,
  n = 1,
  extra = "",
): State {
  const s = structuredClone(old),
    { d, bag, plots, animals, flags, fixed } = s,
    q = season(d),
    p = plots[i];
  const once = (key: string) => {
    check(!flags.includes(key), "今天已经完成啦");
    flags.push(key);
  };
  const take = (k: number, v = 1) => {
    check(bag[k] >= v, "还缺 " + (v - bag[k]) + " 份" + names[k]);
    bag[k] -= v;
  };
  const spend = (v: number, label: string) => {
    check(s.gold + v >= 0, "还差 " + (-v - s.gold) + " 金");
    s.gold += v;
    if (v)
      s.log = [
        date(d) + " " + label + " " + (v > 0 ? "+" : "") + v,
        ...s.log,
      ].slice(0, 30);
  };
  const love = (k: number, v: number) =>
    (s.love[k] = Math.min(30, s.love[k] + v));
  const pick = (k: number) => {
    const a = plots[k];
    if (a && ready(a)) {
      bag[a.id]++;
      s.book[a.id] = true;
      plots[k] = null;
      s.harvest++;
    }
  };
  const water = (k: number) => {
    const a = plots[k];
    if (a) a.wet = true;
  };
  const o = [...s.taken, ...s.orders][i];
  check(Number.isSafeInteger(i) && Number.isSafeInteger(n));
  switch (act) {
    case "outfit": {
      check(i >= 0 && i < looks.length);
      const look = looks[i];
      if (!owned(s.unlocks, i)) {
        check(extra === "buy", "请确认解锁");
        spend(-look.cost, "衣橱·" + look.title);
        (s.unlocks ??= []).push(i);
      }
      s.look = i;
      break;
    }
    case "plant":
      check(
        i >= 0 && i < plots.length && !p && shelf(d).includes(n),
        "请选择当季种子和空地",
      );
      take(n + 27);
      plots[i] = { id: n, age: 0, wet: weather(d) !== "晴" };
      break;
    case "water":
      check(p);
      water(i);
      break;
    case "clear":
      check(p && !ready(p));
      plots[i] = null;
      break;
    case "pick":
      check(ready(p), "还没成熟");
      pick(i);
      break;
    case "basket":
    case "irrigate":
      check(
        i >= 0 &&
          i * 6 < plots.length &&
          (act === "basket" || plots.length > 6),
      );
      for (let k = i * 6; k < i * 6 + 6; k++)
        act === "basket" ? pick(k) : water(k);
      break;
    case "feed": {
      const group = animals.filter((a, k) => !a.fed && (i === -1 || i === k));
      check(group.length, "都吃饱啦");
      take(
        43,
        group.reduce((m, a) => m + (a.kind ? 2 : 1), 0),
      );
      group.forEach((a) => (a.fed = true));
      break;
    }
    case "pet":
      check(!animals[i].pet, "今天摸过啦");
      animals[i].pet = true;
      break;
    case "collect":
      s.stock.forEach((v, k) => (bag[16 + k] += v));
      s.stock = [0, 0, 0];
      break;
    case "buy":
    case "sell":
      check(n > 0 && n <= 1e8, "数量不正确");
      if (act === "buy") {
        check(i === 43 || shelf(d).includes(i - 27));
        spend(-price[i] * n, names[i] + " ×" + n);
        bag[i] += n;
      } else {
        check(i >= 0 && i < 27);
        take(i, n);
        spend(price[i] * n, names[i] + " ×" + n);
      }
      break;
    case "stall":
      check(fixed[0] && shelf(d).includes(i));
      once(act);
      take(i);
      spend(Math.floor(price[i] * 1.5), "桥头小摊");
      break;
    case "help":
      check(
        s.gold < price[q * 4 + 27] &&
          !plots.some(Boolean) &&
          !bag.slice(0, 27).some(Boolean) &&
          !shelf(d).some((k) => bag[k + 27]),
        "有在种作物可免费浇水，有货可卖或还能买种",
      );
      once(act);
      bag[q * 4 + 27] += 2;
      break;
    case "fodder":
      check(fixed[2] && fixed[2] < d, "晒场建好次日起可领");
      once(act);
      bag[43] += 2;
      break;
    case "build": {
      const cost = costs[i][tier(s, i)];
      check(cost, "已达上限");
      spend(-cost, builds[i]);
      if (!i) plots.push(...Array(6).fill(null));
      else if (i === 1) s.jobs.push(null);
      else animals.push(animal(i - 2));
      break;
    }
    case "craft": {
      check(i >= 0 && i < s.jobs.length && !s.jobs[i] && recipes[n - 19]);
      if (n === 26)
        check(/^(0|4|8|12),(0|4|8|12)$/.test(extra), "请选两份快熟菜");
      const r =
        n === 26 ? [...extra.split(",").map(Number), 16] : recipes[n - 19];
      check(
        n !== 26 ||
          (r.length === 3 && r.slice(0, 2).every((k) => quick.includes(k))),
      );
      r.forEach((k) => take(k));
      s.jobs[i] = { item: n, due: d + ([24, 25].includes(n) ? 2 : 1) };
      break;
    }
    case "get": {
      const j = s.jobs[i];
      if (!j || j.due > d) throw Error("尚未完工");
      bag[j.item]++;
      s.jobs[i] = null;
      break;
    }
    case "accept":
    case "drop":
    case "deliver":
      check(o && o.id === extra, "订单已变化");
      if (act === "accept") {
        check(s.orders.includes(o) && s.taken.length < 2, "最多接两单");
        s.taken.push(o);
      } else {
        if (act === "deliver") {
          o.items.forEach((k) => take(k));
          spend(reward(o), "交单");
          love(o.who, 1);
        } else check(s.taken.includes(o));
        s.taken = s.taken.filter((x) => x !== o);
      }
      s.orders = s.orders.filter((x) => x !== o);
      break;
    case "refresh":
      check(fixed[1] && s.orders[i]);
      once(act);
      {
        const old = s.orders[i],
          slot = Number(old.id.split("-")[2]);
        check([0, 1, 2].includes(slot), "此委托暂不能更换，明日更新");
        const key = (o: Order) => o.who + ":" + [...o.items].sort().join();
        for (let j = 1; j <= 8; j++) {
          const next = offers(s, j)[slot];
          if (
            ![...s.orders, ...s.taken].some(
              (x) => key(x) === key(next) || x.id === next.id,
            )
          ) {
            s.orders[i] = next;
            break;
          }
        }
        check(s.orders[i] !== old, "暂无新委托，次数保留");
      }
      break;
    case "chat":
    case "give":
      once(act + i);
      if (act === "give") {
        check(n >= 0 && n < 27);
        take(n);
      }
      love(i, act === "give" && likes[i].includes(n) ? 3 : 1);
      break;
    case "repair": {
      check(!fixed[i] && d >= opens[i]);
      const list = materials(s, i, n);
      check(i !== 3 || list.length === (n ? 8 : 4), "需要任意两份加工品");
      list.forEach((k) => take(k));
      spend(-fees[i], projects[i]);
      fixed[i] = d;
      break;
    }
    case "fair":
      check(d % 10 === 0 && !s.souvenirs[q] && shelf(d).includes(i));
      take(i);
      s.souvenirs[q] = true;
      break;
    case "donate":
      check(s.donated[i - 19] === false);
      take(i);
      s.donated[i - 19] = true;
      break;
    case "decor":
      s.decor[i] = !s.decor[i];
      break;
    case "read":
      if (!s.read.includes(extra)) s.read.push(extra);
      break;
    case "skip":
      s.guide = false;
      break;
    case "slow":
      s.slow = !s.slow;
      break;
    case "rename":
      [s.name, s.farm, s.end] = JSON.parse(extra);
      break;
    case "sleep":
      check(i === d, "日期已变化");
      plots.forEach((a) => {
        if (a) {
          if (a.wet && !ready(a)) a.age++;
          a.wet = weather(d + 1) !== "晴";
        }
      });
      animals.forEach((a) => {
        if (a.fed && (a.kind !== 2 || ++a.wool === 2)) {
          s.stock[a.kind]++;
          a.wool = 0;
        }
        a.fed = a.pet = false;
      });
      if (d % 10 === 0 && d <= 40)
        s.album.push(
          date(d) +
            " · 收获 " +
            s.harvest +
            " 份 · " +
            (projects.filter((_, k) => fixed[k]).join("、") || "溪畔初居"),
        );
      if (fixed.every(Boolean) && !s.album.some((x) => x.startsWith("长桌")))
        s.album.push(
          "长桌 · " +
            s.farm.slice(0, 14) +
            " · " +
            date(d) +
            " · " +
            s.love.join("/"),
        );
      s.d++;
      s.orders = offers(s);
      s.flags = [];
      break;
    default:
      throw Error("未知操作");
  }
  return s;
}
