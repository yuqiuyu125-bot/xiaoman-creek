import assert from "node:assert/strict";
import {
  initial,
  applyAction,
  parse,
  ready,
  shelf,
  offers,
  type State,
} from "../src/game.ts";
import { price, season } from "../src/data.ts";
import fs from "node:fs";
let s = initial(1),
  actions = 0;
function a(
  ...args: Parameters<typeof applyAction> extends [State, ...infer T]
    ? T
    : never
) {
  s = applyAction(s, ...args);
  actions++;
}
const sleep = () => a("sleep", s.d);
function first() {
  a("basket");
  a("deliver", 0, 1, "first");
  assert.throws(() => a("deliver", 0, 1, "first"));
  for (let k of [0, 2, 4, 5]) a("plant", k, 0);
  for (let i = 0; i < 6; i++) a("water", i);
  a("feed", -1);
  assert.deepEqual([s.gold, s.bag[27], s.bag[43]], [90, 0, 2]);
  sleep();
  a("basket");
  a("collect");
  assert.deepEqual([s.bag[0], s.bag[1], s.bag[16]], [4, 2, 2]);
}
first();
const day2 = parse(s);
for (let k of [0, 1, 16]) a("sell", k, s.bag[k]);
assert.equal(s.gold, 206);
s = day2;
a("repair", 0, 0);
a("stall", 0);
a("sell", 0, 3);
assert.equal(s.gold, 144);
assert.throws(() => a("repair", 0, 0));
assert.throws(() => a("stall", 0));
console.log("A01–03 OK");
a("buy", 27);
a("plant", 0, 0);
sleep();
assert(!ready(s.plots[0]));
a("buy", 27);
a("plant", 1, 0);
assert(s.plots[1]?.wet);
a("water", 1);
sleep();
assert(ready(s.plots[0]) && ready(s.plots[1]));
assert.throws(() => a("sleep", 3));
s = initial();
while (s.d < 10) sleep();
a("buy", 28);
a("plant", 2, 1);
a("water", 2);
sleep();
a("water", 2);
sleep();
assert(ready(s.plots[2]));
s = initial();
s.gold = 3000;
a("build", 4);
a("build", 1);
s.bag[17] = 2;
a("craft", 0, 24);
a("feed", 2);
sleep();
s = parse(JSON.parse(JSON.stringify(s)));
sleep();
a("get", 0);
a("feed", 2);
sleep();
a("collect");
assert.deepEqual([s.bag[17], s.bag[24], s.bag[18]], [0, 1, 1]);
s = initial();
s.bag.fill(0);
s.plots.fill(null);
s.gold = 0;
a("help");
assert.equal(s.bag[27], 2);
assert.throws(() => a("help"));
assert.throws(() => a("buy", 27, -1));
assert.throws(() => a("sell", 0));
for (let i = 0; i < 100; i++) {
  s.seed = i;
  assert(offers(s).every((o) => o.items.every((k) => k < 4 || k === 16)));
}
assert.throws(() => parse({ ...s, schemaVersion: 3 }));
assert.throws(() => parse({ ...s, gold: -5 }));
assert.equal(parse({ ...s, schemaVersion: 1 }).schemaVersion, 2);
console.log("A04–08, schema OK");
function simulate(strategy: number, seed: number, length: number) {
  actions = 0;
  s = initial(seed);
  first();
  const report: any[] = [];
  for (let d = 2; d <= length; d++) {
    let q = season(d),
      crop = 4 * q;
    if (d > 2) {
      for (let k = 0; k < s.plots.length / 6; k++) a("basket", k);
      a("collect");
    }
    if (d === 2) a("repair", 0, 0);
    if (s.jobs[0] && s.jobs[0].due <= d) a("get", 0);
    if (d === 11 || d === 21 || d === 31) if (!strategy) a("repair", q, 1);
    if (!strategy && [18, 19, 28, 29].includes(d)) a("craft", 0, 23);
    if (s.fixed[2] && d > 21) a("fodder");
    if (strategy === 1)
      for (let k = 2; k >= 0; k--) {
        const o = s.orders[k];
        if (
          o &&
          o.items.every(
            (i) => s.bag[i] >= o.items.filter((j) => j === i).length,
          )
        )
          a("deliver", k, 1, o.id);
      }
    if (strategy === 2 && s.jobs.length && s.bag[16] >= 2) a("craft", 0, 23);
    let best = shelf(d)
      .reverse()
      .find((i) => s.bag[i]);
    if (best !== undefined) a("stall", best);
    for (let i = 0; i < 27; i++)
      if (s.bag[i] && (strategy || i < 16 || (i === 16 && d <= 26)))
        a("sell", i, s.bag[i]);
    if (!strategy) {
      if (d === 4) a("build", 0);
      if (d === 7) a("build", 1);
    } else {
      if (!s.jobs.length && s.gold > 280 && strategy === 2) a("build", 1);
      if (
        s.plots.length === 6 &&
        s.gold > (strategy === 2 ? 320 : 295) &&
        (strategy !== 2 || s.jobs.length)
      )
        a("build", 0);
      if (!s.jobs.length && s.gold > 460) a("build", 1);
      if (s.animals.length === 2 && s.gold > 620) a("build", 3);
      if (s.plots.length === 12 && s.gold > 810) a("build", 0);
    }
    let need = s.animals.length === 2 ? 2 : 4;
    if (s.bag[43] < need) a("buy", 43, need - s.bag[43]);
    a("feed", -1);
    let empty = s.plots.filter((x) => !x).length;
    if (strategy === 1 && s.gold > empty * price[crop + 30] + 30) crop += 3;
    if (empty) a("buy", crop + 27, empty);
    s.plots.forEach((p, k) => {
      if (!p) a("plant", k, crop);
      if (s.plots.length === 6) a("water", k);
    });
    if (s.plots.length > 6)
      for (let j = 0; j < s.plots.length / 6; j++) a("irrigate", j);
    const expected: Record<number, number> = {
      2: 120,
      4: 84,
      7: 270,
      11: 544,
      21: 1719,
      31: 2822,
      40: 3965,
    };
    if (!strategy && expected[d]) assert.equal(s.gold, expected[d], "day " + d);
    report.push({
      d,
      gold: s.gold,
      plots: s.plots.length,
      jobs: s.jobs.length,
      cow: s.animals.length > 2,
      actions,
      value: s.bag.slice(0, 27).reduce((m, v, k) => m + v * price[k], 0),
    });
    sleep();
    assert(s.gold >= 0 && s.bag.every((v) => v >= 0));
  }
  return report;
}
const results = [0, 1, 2].map((k) => simulate(k, 42, 40));
for (const r of results)
  console.log(
    r.find((a) => a.plots === 12)?.d,
    r.find((a) => a.jobs)?.d,
    r.find((a) => a.cow)?.d,
    r[38],
  );
fs.writeFileSync("docs/routes.json", JSON.stringify(results, null, 2));
for (let k = 0; k < 100; k++) simulate(k % 3, k, 80);
console.log("100 × 80 OK");
s = initial();
s.gold = 5000;
a("build", 0);
a("build", 0);
a("plant", 6, 0);
a("plant", 12, 0);
a("irrigate", 1);
assert(s.plots[6]?.wet && !s.plots[12]?.wet);
a("drop", 0, 1, "first");
for (let d = 1; d <= 40; d++) {
  for (let k = 0; k < 3; k++) a("chat", k);
  sleep();
}
assert.deepEqual(s.love, [30, 30, 30]);
assert.equal(s.album.length, 4);
s.bag[0] = 20;
s.bag[16] = 8;
s.bag[23] = 4;
for (let k = 0; k < 4; k++) a("repair", k, 1);
sleep();
sleep();
assert.equal(s.album.length, 5);
assert(s.album[4].startsWith("长桌"));
s = initial();
s.gold = 5000;
a("build", 1);
s.bag[0] = 1;
s.bag[4] = 1;
s.bag[16] = 1;
a("craft", 0, 26, "0,4");
sleep();
a("get");
assert.equal(s.bag[26], 1);
assert.throws(() => a("get"));
console.log("A09 + mixed recipe OK");
