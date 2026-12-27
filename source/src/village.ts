import { plant } from "./crops.ts";
import { ready, type State } from "./game.ts";
import { weather, season } from "./data.ts";
type Point = [number, number];
const W = 94,
  H = 167;
const roads = [
  [45, 86, 12],
  [34, 81, 5],
  [30, 78, 4],
  [45, 86, 12],
  [54, 78, 7],
  [61, 67, 5],
  [59, 51, 3],
  [63, 44, 3],
  [69, 40, 3],
  [74, 37, 2],
  [81, 36, 2],
  [88, 39, 2],
  [85, 36, 2],
  [77, 32, 3],
  [68, 27, 3],
  [69, 22, 2],
  [45, 86, 12],
  [55, 94, 6],
  [58, 109, 5],
  [57, 130, 4],
  [42, 144, 5],
  [49, 158, 5],
  [57, 118, 4],
  [74, 118, 4],
  [44, 87, 10],
  [16, 94, 6],
  [54, 130, 4],
  [15, 139, 4],
];
function terrain(bridge: boolean) {
  const grid = new Uint8Array(W * H);
  for (let i = 1; i < roads.length; i++) {
    if ([3, 15, 20, 22, 24].includes(i)) continue;
    const [x, y, r] = roads[i - 1],
      [u, v, s] = roads[i];
    for (let j = 0; j <= 32; j++) {
      const t = j / 32,
        a = x + (u - x) * t,
        b = y + (v - y) * t,
        d = r + (s - r) * t;
      for (let l = Math.floor(b - d); l <= b + d; l++)
        for (let k = Math.floor(a - d); k <= a + d; k++)
          if (Math.hypot(k - a, l - b) <= d && (bridge || l >= 46))
            grid[l * W + k] = 1;
    }
  }
  return grid;
}
let pos: Point = [45, 85],
  lastFarm = "",
  face = 1;
export function village(
  c: HTMLCanvasElement,
  s: State,
  zone: number,
  paused: boolean,
  visit: (id: string) => void,
) {
  const g = c.getContext("2d")!,
    grid = terrain(!!s.fixed[0]);
  const index = ([x, y]: Point) => Math.round(y) * W + Math.round(x);
  if (lastFarm !== s.farmId || !grid[index(pos)]) pos = [45, 85];
  lastFarm = s.farmId;
  const calm = s.slow || matchMedia("(prefers-reduced-motion:reduce)").matches;
  let path: Point[] = [],
    action = "",
    raf = 0,
    previous = 0,
    anim = 0,
    walk = 0,
    dirty = true;
  function route(x: number, y: number, id = "") {
    const start = index(pos),
      q = [start],
      parent = new Int32Array(grid.length).fill(-1);
    parent[start] = start;
    let best = start,
      dist = Infinity;
    for (let i = 0; i < q.length; i++) {
      const k = q[i],
        v = Math.hypot((k % W) - x, Math.floor(k / W) - y);
      if (v < dist) {
        dist = v;
        best = k;
      }
      for (const z of [1, -1, W, -W, W + 1, W - 1, -W - 1, -W + 1]) {
        if (grid[k + z] && parent[k + z] === -1) {
          parent[k + z] = k;
          q.push(k + z);
        }
      }
    }
    path = [];
    for (let p = best; p !== start; p = parent[p])
      path.push([p % W, Math.floor(p / W)]);
    action = id;
    dirty = true;
    if (calm && path.length) {
      pos = path[0];
      path = [];
    }
  }
  function target(x: number, y: number) {
    if (y < 42 && x >= 42 && !s.fixed[0]) return route(60, 49, "修复册");
    if (y < 31 && x >= 42 && x < 72) return route(68, 26, "加工坊");
    if (y < 34 && x > 89) return route(78, 32, "溪边漫步");
    if (y < 33 && x >= 74) return route(77, 32, "村民");
    if (y < 42 && x < 42) return route(33, 79, "农舍");
    if (y < 48 && x > 55 && !s.fixed[0]) return route(60, 49, "修复册");
    if (x < 54 && y < 77) {
      if (y > 68 && x > 22 && x < 36) return route(31, 80, "猫");
      return route(34, 79, "农舍");
    }
    if (x < 42 && y > 131 && y < 146) return route(24, 136, "圈舍");
    if ((x >= 61 && y >= 111 && y <= 127) || (x > 70 && y > 51))
      return route(71, 118, "溪边漫步");
    route(x, y);
  }
  c.onclick = (e) => {
    let r = c.getBoundingClientRect();
    target(
      ((e.clientX - r.left) * W) / r.width,
      ((e.clientY - r.top) * H) / r.height,
    );
  };
  function key(e: KeyboardEvent) {
    if (
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      document.activeElement?.matches("input,textarea")
    )
      return;
    const v: Record<string, Point> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      w: [0, -1],
      s: [0, 1],
      a: [-1, 0],
      d: [1, 0],
    };
    let a = v[e.key];
    if (!a) return;
    e.preventDefault();
    route(pos[0] + a[0] * 3, pos[1] + a[1] * 3);
  }
  const box = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function hero() {
    g.save();
    g.translate(Math.round(pos[0] * 5), Math.round(pos[1] * 5));
    g.scale(face, 1);
    g.fillStyle = "#38251965";
    g.beginPath();
    g.ellipse(0, 0, 26, 6, 0, 0, Math.PI * 2);
    g.fill();
    const step =
      path.length && !calm ? Math.round(Math.sin(walk * 0.85) * 4) : 0;
    for (let i of [-1, 1]) {
      box(i * 8 - 6, -15 + i * step, 13, 14, "#38242a");
      box(i * 8 - 4, -10 + i * step, 10, 6, "#9c542a");
    }
    g.translate(0, -Math.abs(step) / 2);
    const rows = [
      "..........0000...77..",
      ".......000222200770..",
      ".....0022555551270...",
      "....02255551111120...",
      "..00211111112222200..",
      "002555222222111111200",
      "022211111111122222220",
      "...000000000000000...",
      "....0000033333330....",
      "....0000333033300....",
      "....0030333033300....",
      ".....000333333330....",
      "......0033333330.....",
      "......055666550......",
      ".....05554564550.....",
      ".....05544446550.....",
      ".....03344446660.....",
      ".....00044446660.....",
      ".......04444400......",
      ".......0000000.......",
    ];
    const col = [
      "#352427",
      "#f6bb51",
      "#b7742d",
      "#ffcb8e",
      "#34557a",
      "#fff3cd",
      "#cd4326",
      "#7fb93b",
    ];
    rows.forEach((row, j) =>
      [...row].forEach((n, i) => {
        if (n !== ".") box(i * 3 - 31, j * 3 - 71, 3, 3, col[+n]);
      }),
    );
    g.restore();
  }
  function draw() {
    g.clearRect(0, 0, 470, 835);
    let t = anim / 1000;
    for (let k = 0; k < 6; k++) {
      let p = s.plots[zone * 6 + k],
        x = 48 + (k % 3) * 86,
        y = 577 + Math.floor(k / 3) * 58;
      if (!p) continue;
      if (p.wet) box(x - 38, y - 21, 76, 45, "#291c2399");
      g.save();
      g.translate(x, y + 14);
      g.scale(2.1, 2.1);
      g.translate(-32, -26);
      plant(g, p.id, ready(p));
      g.restore();
      box(
        x - 3,
        y + 15,
        7,
        6,
        ready(p) ? "#ffda56" : p.wet ? "#6ae3ed" : "#fff7db",
      );
    }
    if (!s.fixed[0]) {
      for (let i = 0; i < 5; i++) box(289 + i * 6, 211, 5, 18, "#543628");
      box(282, 213, 42, 6, "#ffcf80");
      box(282, 222, 42, 4, "#a66630");
    }
    for (let j = 0; j < 22; j++) {
      let x = 374 + ((j * 31) % 76),
        y = 274 + j * 12;
      box(x + Math.sin(t + j) * 5, y, 7, 1, "#fffac3bb");
    }
    for (let j = 0; j < 16; j++) {
      let x = 25 + ((j * 117) % 411),
        y = 200 + ((j * 83) % 545);
      box(x + Math.sin(j + t) * 5, y + Math.cos(t + j) * 6, 2, 2, "#fffbb2");
    }
    if ((s.creek?.marks || 0) >= 2) box(216, 313, 5, 17, "#ffda61");
    if (s.decor[0]) box(94, 347, 14, 13, "#418dce");
    if (s.decor[1]) box(130, 313, 14, 15, "#ffda63");
    if (s.decor[2])
      for (let j = 0; j < 5; j++)
        box(300 + j * 26, 199 - Math.sin(j * 0.77) * 25, 5, 6, "#fffdb9");
    hero();
    let rain = weather(s.d) === "雨",
      snow = weather(s.d) === "雪";
    if (snow || rain)
      for (let i = 0; i < 100; i++)
        box(
          ((i * 113) % 470) + Math.sin(i + t) * 4,
          ((i * 163 + t * (snow ? 23 : 158) * (1 + (i % 5) / 10)) % 850) - 10,
          snow ? 3 : 1,
          snow ? 3 : 9,
          "#ffffffaa",
        );
  }
  function frame(now: number) {
    let dt = previous ? Math.min(85, now - previous) : 0;
    previous = now;
    if (!document.hidden) {
      const prev = anim;
      anim += dt;
      let speed = dt * 0.038;
      while (path.length && speed > 0) {
        const [a, b] = path[path.length - 1],
          x = a - pos[0],
          y = b - pos[1],
          d = Math.hypot(x, y);
        if (Math.abs(x) > 0.05) face = Math.sign(x);
        if (d <= speed) {
          pos = [a, b];
          path.pop();
          speed -= d;
        } else {
          pos = [pos[0] + (x * speed) / d, pos[1] + (y * speed) / d];
          speed = 0;
        }
        dirty = true;
        walk += dt / 60;
      }
      if (
        dirty &&
        c.parentElement!.parentElement!.scrollHeight >
          c.parentElement!.parentElement!.clientHeight + 20
      ) {
        const view = c.parentElement!.parentElement!,
          rr = c.getBoundingClientRect(),
          yy = rr.y + (pos[1] * rr.height) / H;
        if (yy < 80) view.scrollTop += yy - 80;
        else if (yy > innerHeight - 68) view.scrollTop += yy - innerHeight + 68;
      }
      if (dirty || (!calm && Math.floor(prev / 70) !== Math.floor(anim / 70))) {
        draw();
        dirty = false;
      }
      if (!path.length && action) {
        const id = action;
        action = "";
        visit(id);
        return;
      }
    }
    raf = requestAnimationFrame(frame);
  }
  c.parentElement!.dataset.season = String(season(s.d));
  draw();
  if (!paused) {
    window.addEventListener("keydown", key);
    raf = requestAnimationFrame(frame);
  }
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", key);
  };
}
