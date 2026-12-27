import { plant } from "./crops.ts";
import { season, weather } from "./data.ts";
import { ready, type State } from "./game.ts";
export function draw(
  c: HTMLCanvasElement,
  s: State,

  preview = -1,
  night = false,
) {
  const g = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  const q = preview <= -2 ? -preview - 2 : season(s.d),
    winter = q === 3,
    snow = weather(s.d) === "雪",
    fixed = (i: number) => s.fixed[i] || preview === i;
  let frame = 0,
    seed = 42;
  function rand(n: number) {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  }
  function r(x: number, y: number, a: number, b: number, col: string) {
    g.fillStyle = col;
    g.fillRect(Math.round(x), Math.round(y), a, b);
  }
  function oval(x: number, y: number, a: number, b: number, col: string) {
    for (let i = -b; i <= b; i++) {
      const t = Math.round(a * Math.sqrt(1 - (i * i) / (b * b)));
      r(x - t, y + i, 2 * t + 1, 1, col);
    }
  }
  const ink = "#533a32",
    bark = "#985836",
    wood = "#dd9350",
    cream = "#fff3cb",
    white = "#fffdf1",
    leaf = "#477046",
    light = "#b3da58",
    blue = "#414b5b",
    gold = "#ffca43";
  function chicken(x: number, y: number, k: number) {
    const a = frame % 4 === k ? 3 : 0;
    oval(x, y + 4, 5, 1, "#71533255");
    r(x - 2, y + 2, 1, 3, bark);
    r(x + 1, y + 2, 1, 3, bark);
    oval(x, y, 4, 3, ink);
    oval(x, y - 1, 4, 3, cream);
    r(x + 3, y - 4, 2, 3, white);
    r(x - 5, y - 6 + a, 4, 5, white);
    r(x - 5, y - 7 + a, 3, 1, "#d64428");
    r(x - 6, y - 3 + a, 2, 1, wood);
    r(x - 4, y - 5 + a, 1, 1, ink);
    r(x - 1, y, 3, 1, wood);
  }
  function house(x: number, y: number, a: number, b: number) {
    r(x - 2, y - 1, a + 5, 4, "#70533255");
    r(x, y - b, a, b, ink);
    r(x + 1, y - b, a - 2, b - 2, "#e0c798");
    r(x + 2, y - b + 2, a - 5, b - 5, cream);
    for (let i = 0; i < a; i += 9) r(x + i, y - b, 2, b, bark);
    r(x + 4, y - 13, 9, 13, ink);
    r(x + 5, y - 12, 7, 12, bark);
    r(x + 6, y - 11, 1, 10, wood);
    r(x + 10, y - 6, 1, 1, gold);
    r(x + a - 13, y - 12, 9, 8, ink);
    for (let i = 0; i < 3; i++)
      r(
        x + a - 12 + i * 3,
        y - 11,
        2,
        6,
        winter || night ? "#ffb743" : "#81adb1",
      );
    for (let j = 0; j < 12; j++) {
      const u = Math.floor(j * 0.8);
      r(
        x + 5 - u,
        y - b - 10 + j,
        a - 10 + u * 2,
        2,
        j % 3 === 0 ? "#293848" : blue,
      );
      for (let i = x + 6 - u; i < x + a - 5 + u; i += 4)
        r(i, y - b - 10 + j, 2, 1, winter && j < 8 ? white : "#657583");
    }
    r(x + 3, y - b - 11, a - 6, 2, winter ? white : "#2a3545");
    for (const k of [x - 5, x + a + 2]) {
      r(k, y - b - 1, 4, 3, blue);
      r(k + 1, y - b - 2, 2, 1, ink);
    }
    r(x + 16, y - b + 3, 1, 7, bark);
    oval(x + 16, y - b + 6, 2, 3, "#d94426");
    r(x + 15, y - b + 5, 1, 3, gold);
  }
  function tree(x: number, y: number, t: number, pink = false) {
    const palette =
      pink && q === 0
        ? ["#bc6574", "#ed8e98", "#ffb3b5", "#ffe2cd"]
        : [
            ["#446d48", "#6c9b42", "#a2c54e", "#d7e86d"],
            ["#215c50", "#348156", "#6bab41", "#bad954"],
            ["#a34c29", "#e47936", "#f9ae33", "#ffdc62"],
            ["#7a8186", "#a9bdc2", "#dbe7df", "#fffefa"],
          ][q];
    oval(x, y, t, 2, "#53684255");
    r(x - 2, y - t * 2, 4, t * 2, ink);
    r(x - 1, y - t * 2, 2, t * 2, bark);
    for (let i = 0; i < t; i++) {
      r(x - i, y - 5 - i, 2, 2, ink);
      r(x + i, y - 4 - i, 2, 2, bark);
    }
    for (let i = 0; i < 19; i++) {
      const a = x + rand(t * 2) - t,
        b = y - t - rand(t) - 5,
        v = 3 + rand(4);
      oval(a, b, v, v - 1, palette[0]);
      oval(a, b - 2, v, v - 1, palette[1]);
      oval(a - 1, b - 3, v - 1, v - 2, palette[2]);
      r(a - 2, b - v, 3, 1, palette[3]);
    }
  }
  if (w === 64) {
    const k = Number(c.dataset.k),
      p = s.plots[k],
      wet = p?.wet;
    r(0, 0, w, h, "#744329");
    r(1, 1, 62, h - 3, "#f4bd72");
    r(2, 2, 60, h - 5, wet ? "#774332" : "#b66b3e");
    for (let j = 5; j < h - 4; j += 7) {
      r(4, j, 56, 4, wet ? "#593b30" : "#955032");
      r(4, j - 1, 56, 2, wet ? "#98613f" : "#db9150");
    }
    for (let j = 0; j < 64; j++)
      r(
        4 + rand(55),
        4 + rand(h - 9),
        rand(3) + 1,
        1,
        j % 2 ? "#ffdb8844" : "#522a2355",
      );
    if (!p) {
      r(28, 18, 9, 2, "#f6c483");
      r(31, 15, 3, 8, "#f6c483");
      return;
    }
    plant(g, p.id, ready(p));
    if (p.age > 0 && !ready(p)) {
      r(10, 31, 44, 2, ink);
      r(10, 31, Math.floor((44 * p.age) / ((p.id % 4) + 1)), 2, light);
    }
    if (wet) {
      oval(56, 8, 3, 3, "#56cbef");
      r(55, 3, 2, 4, "#b9f6ff");
    }
    return;
  }
  r(
    0,
    0,
    w,
    h,
    night ? "#263758" : ["#a6deec", "#8bd3ea", "#ffdb9a", "#bfd9e3"][q],
  );
  oval(145, 11, 7, 7, "#fff3ba");
  for (let k = 0; k < 10; k++)
    oval(
      rand(195),
      3 + rand(17),
      9 + rand(12),
      1,
      night ? "#435374" : "#fffbe0",
    );
  for (let i = 0; i < 195; i++) {
    const y = Math.floor(24 + 7 * Math.sin(i / 13) + 3 * Math.cos(i / 6));
    r(i, y, 1, 30, night ? "#41516b" : "#87b9b2");
    r(
      i,
      Math.floor(30 + 6 * Math.cos(i / 18)),
      1,
      26,
      night ? "#304258" : "#65998c",
    );
  }
  const grass = ["#b3d86a", "#8eca51", "#eec363", "#eaf5ee"][q];
  r(0, 38, 195, 82, grass);
  for (let i = 0; i < 700; i++)
    r(
      rand(195),
      39 + rand(80),
      1 + rand(3),
      1,
      i % 2 ? "#58753844" : "#fff49088",
    );
  const water: { x: number; y: number }[] = [];
  for (let j = 0; j < 82; j++) {
    const x = 98 + Math.round(10 * Math.sin(j / 13)),
      a = 9 + Math.floor(j / 6);
    r(x - a - 3, 38 + j, 2 * a + 6, 1, bark);
    r(x - a, 38 + j, 2 * a, 1, night ? "#365878" : "#53acba");
    r(x - a, 38 + j, 2, 1, "#9ce7d4");
    water.push({ x: x - a + rand(2 * a - 6), y: 38 + j });
  }
  for (let i = 0; i < 8; i++) tree(i * 28, 43 + rand(7), 6, i % 3 === 1);
  for (let j = 0; j < 52; j++) {
    const x = 45 + Math.floor(Math.sin(j / 13) * 12);
    r(x, 68 + j, 16, 1, "#eaca87");
    if (j % 5 === 1)
      r(x + rand(9), 68 + j, 7, 3, winter ? "#9fb6ba" : "#fce3af");
  }
  r(46, 79, 104, 11, "#eac98c");
  r(26, 32, 5, 17, ink);

  house(17, 70, 46, 23);
  house(137, 64, 32, 17);
  if (s.animals.some((a) => a.kind === 1)) house(109, 49, 23, 12);
  if (s.animals.some((a) => a.kind === 2)) house(164, 52, 22, 12);
  if (s.jobs.length) house(160, 87, 28, 15);
  else {
    for (let i = 0; i < 26; i += 4) {
      r(164 + i, 83, 2, 1, cream);
      r(164 + i, 68, 2, 1, cream);
    }
  }
  for (let i = 0; i < 40; i += 6) {
    r(119 + i, 87, 3, 9, bark);
    r(120 + i, 87, 1, 8, wood);
  }
  r(118, 90, 43, 2, wood);
  for (let j = 0; j < 32; j += 3)
    if (fixed(0) || j < 10 || j > 20) {
      r(72 + j, 76, 3, 16, ink);
      r(72 + j, 77, 2, 14, wood);
      r(72 + j, 78, 2, 1, cream);
    }
  for (let x of [72, 101]) {
    r(x, 72, 3, 10, ink);
    r(x, 85, 3, 9, bark);
  }
  if (fixed(0)) {
    r(111, 61, 17, 11, bark);
    for (let i = 0; i < 6; i++)
      r(109 + i * 4, 58, 4, 6, i % 2 ? cream : "#e64b32");
    r(110, 68, 21, 2, wood);
  }
  if (fixed(1)) house(62, 56, 25, 13);
  if (fixed(2)) for (let i = 0; i < 3; i++) oval(132 + i * 11, 105, 5, 3, wood);
  if (fixed(3) || night) {
    oval(101, 106, 15, 3, ink);
    for (let i = 0; i < 3; i++) {
      oval(92 + i * 8, 101, 2, 4, gold);
      r(92 + i * 8, 110, 2, 5, wood);
    }
  }
  tree(7, 89, 14, true);
  tree(188, 65, 13, true);
  tree(4, 124, 13, true);
  tree(182, 122, 13, q === 0);
  if (q === 0 || q === 2)
    for (let i = 0; i < (q === 0 ? 2 : 5); i++) {
      let x = 87 + 9 * i,
        y = 9 + Math.abs(2 - i) * 2;
      r(x, y, 2, 1, blue);
      r(x + 2, y + 1, 2, 1, blue);
      r(x + 4, y, 2, 1, blue);
    }
  if (q === 0 || q === 1)
    for (let i = 0; i < 9; i++) {
      let x = 56 + i * 2;
      r(x, 36, 1, 7 + rand(11), q ? "#3b8340" : "#85ae33");
    }
  if (q === 1) {
    r(116, 98, 23, 11, "#dfb45b");
    for (let k = 0; k < 6; k++) r(116 + 4 * k, 98, 1, 11, cream);
  }
  if (q === 2)
    for (let k = 0; k < 10; k++) {
      let x = 67 + rand(12),
        y = 100 + rand(20);
      r(x, y - 9, 1, 10, bark);
      oval(x, y - 9, 1, 3, gold);
    }
  if (winter)
    for (let k = 0; k < 6; k++)
      oval(41 + (k % 2) * 4, 99 + k * 3, 1, 1, "#98b2ba");
  if (fixed(1)) {
    oval(88, 49, 3, 4, ink);
    r(86, 50, 5, 3, cream);
    r(85, 53, 7, 6, "#6b699b");
  }
  if (q === 1)
    for (let i = 0; i < 6; i++) {
      oval(91 + i * 4, 103 + i, 4, 2, leaf);
      oval(91 + i * 4, 101 + i, 2, 1, "#ffa7ba");
    }
  for (let i = 0; i < 36; i++) {
    let x = rand(195),
      y = 96 + rand(24);
    if (x < 35 || x > 127) {
      r(x, y, 1, 3, leaf);
      r(x - 1, y, 3, 1, i % 2 ? "#ff8983" : white);
    }
  }
  r(67, 67, 2, 11, bark);
  r(64, 65, 9, 7, s.decor[0] ? "#367eb6" : "#bf4431");
  r(65, 67, 6, 2, white);
  oval(33, 83, 4, 3, wood);
  r(30, 78, 2, 3, wood);
  r(35, 78, 2, 3, wood);
  r(31, 82, 1, 1, ink);
  r(35, 82, 1, 1, ink);
  if (s.love[0] >= 15) {
    r(51, 84, 2, 10, bark);
    r(44, 84, 16, 5, wood);
  }
  if (s.decor[1]) {
    r(20, 55, 6, 8, gold);
    r(47, 55, 6, 8, gold);
  }
  if (s.love[1] >= 15 || s.decor[2])
    for (let i = 0; i < 5; i++)
      oval(75 + i * 6, 73, 1, 2, s.decor[2] ? white : gold);

  const marks = s.creek?.marks ?? 0;
  if (marks >= 2) {
    r(59, 50, 1, 8, bark);
    oval(59, 58, 3, 2, gold);
    r(59, 60, 1, 4, "#c44637");
  }
  if (marks >= 5) {
    r(66, 89, 2, 12, bark);
    r(64, 85, 6, 6, ink);
    r(65, 86, 4, 4, gold);
  }
  if (marks >= 8) {
    r(22, 54, 10, 10, ink);
    r(23, 55, 8, 8, cream);
    oval(27, 59, 3, 2, "#4c998c");
  }
  const fan = fixed(1);
  const pixels = g.getImageData(0, 0, w, h).data;
  const streams = water.filter(({ x, y }) => {
    for (let i = x; i < x + 8; i++) {
      const p = 4 * (i + y * w);
      if (
        pixels[p] !== (night ? 54 : 83) ||
        pixels[p + 1] !== (night ? 88 : 172)
      )
        return false;
    }
    return true;
  });
  const drops = Array.from(
    { length: weather(s.d) !== "晴" && !night && preview > -2 ? 75 : 0 },
    () => ({
      x: rand(w),
      y: rand(h),
      speed: snow ? 7 + rand(60) / 10 : 32 + rand(150) / 10,
      px: 0,
      py: 0,
    }),
  );
  const dw = snow ? 2 : 1,
    dh = snow ? 2 : 4;
  function paint(t: number) {
    frame = Math.floor(t / 450);
    chicken(130, 75, 1);
    chicken(147, 81, 3);
    if (fan) oval(82 + (frame % 2), 54, 3, 3, cream);
    for (const { x, y } of streams) {
      const pos = x + 2 + 2 * Math.sin(t / 900 + y * 0.31);
      const left = Math.floor(pos),
        f = pos - left;
      r(left + 1, y, 3, 1, "#e1fbeb88");
      g.globalAlpha = 1 - f;
      r(left, y, 1, 1, "#e1fbeb88");
      g.globalAlpha = f;
      r(left + 4, y, 1, 1, "#e1fbeb88");
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 3; i++) {
      const age = (t / 450 + i * 4) % 12;
      g.globalAlpha = Math.sin((Math.PI * age) / 12) * 0.68;
      oval(28 + age * 0.5, 30 - age, 2 + Math.floor(age / 4), 2, "#fffae5");
    }
    g.globalAlpha = 1;
    for (const d of drops) {
      d.px = d.x + (snow ? Math.round(2 * Math.sin(t / 1100 + d.y)) : 0);
      d.py = Math.floor((d.y + (t * d.speed) / 1000) % (h + dh)) - dh;
      r(d.px, d.py, dw, dh, "#ffffffaa");
    }
  }
  if (!c.matches(".scene canvas,.start canvas") || night) {
    paint(0);
    if (night) {
      r(0, 0, 195, 120, "#391f5944");
      r(43, 94, 109, 10, bark);
      for (let i = 0; i < 3; i++) {
        oval(65 + i * 30, 89, 5, 5, ink);
        oval(65 + i * 30, 91, 4, 3, cream);
        oval(65 + i * 30, 99, 4, 2, gold);
      }
    }

    return;
  }
  // Restore only the areas touched by the previous frame.
  const base = document.createElement("canvas");
  base.width = w;
  base.height = h;
  base.getContext("2d")!.drawImage(c, 0, 0);
  function restore(x: number, y: number, width: number, height: number) {
    g.drawImage(base, x, y, width, height, x, y, width, height);
  }
  return (time: number) => {
    restore(65, 38, 66, 82);
    restore(23, 15, 18, 19);
    restore(123, 67, 31, 21);
    for (const d of drops) restore(d.px, d.py, dw, dh);
    paint(time);
  };
}
