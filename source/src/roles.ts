import { frameData } from "./frameData.ts";
import type { Pose } from "./hero.ts";
import { prepareLan, paintLan, handForFishing } from "./lan.ts";
import { readColorAtlas, readImage, readSprite } from "./image.ts";

const atlases = new Map<number, HTMLImageElement | HTMLCanvasElement>();
const pending = new Map<number, Promise<void>>();
let portraits: HTMLImageElement | HTMLCanvasElement | undefined;
let portraitRequest: Promise<void> | undefined;

export function loadPortraits() {
  if (portraits) return Promise.resolve();
  return (portraitRequest ??= readColorAtlas("./closet-portraits.jpg")
    .catch(() => readImage("./closet.webp"))
    .then((image) => {
      portraits = image;
    })
    .finally(() => {
      portraitRequest = undefined;
    }));
}

export function paintPortrait(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  id: number,
  size: number,
) {
  if (!id || !portraits) return false;
  const cell = portraits.width / 5;
  const span = (cell === 216 ? 216 / 186 : 128 / 121) * 82 * size;
  const base = cell === 216 ? 204 / 216 : 125 / 128;
  c.drawImage(
    portraits,
    ((id - 1) % 5) * cell,
    Math.floor((id - 1) / 5) * cell,
    cell,
    cell,
    x - span / 2,
    y - span * base,
    span,
    span,
  );
  return true;
}

let pinned = 0;
export function pin(id: number) {
  pinned = id;
}
export function loadRole(id: number): Promise<void> {
  if (!id || atlases.has(id)) return Promise.resolve();
  if (id === 1) return prepareLan();
  let req = pending.get(id);
  if (!req) {
    req = readSprite("./role-" + id + ".webp", "./role-" + id + "-color.jpg")
      .then((img) => {
        atlases.set(id, img);
        while (atlases.size > 3) {
          const oldest = [...atlases.keys()].find((k) => k !== pinned)!;
          atlases.delete(oldest);
        }
      })
      .finally(() => pending.delete(id));
    pending.set(id, req);
  }
  return req;
}
const paths = [
  [0, 1, 0, 2],
  [5, 6, 5, 6],
  [7, 8, 7, 9],
  [10, 11, 10, 11],
  [12, 13, 12, 14],
];
function select(d: number, t: number, pose: Pose, f: number) {
  if (pose === "walk") return paths[d][Math.floor(t * 7.7) % 4];
  if (pose === "idle") {
    if (d) return paths[d][0];
    const v = t % 7;
    return v > 4.8 && v < 5.7
      ? 4
      : (v > 2.4 && v < 2.59) || (v > 5.7 && v < 5.87)
        ? 3
        : 0;
  }
  switch (pose) {
    case "plant":
      return 15;
    case "water":
      return 16;
    case "pick":
      return f < 0.38 ? 15 : 17;
    case "cast":
      return f < 0.28 ? 19 : f < 0.84 ? 20 : 18;
    case "fish":
      return 18;
    case "reel":
      return f < 0.86 ? 19 : 18;
    case "strike":
      return f > 0.16 && f < 0.78 ? 22 : 21;
    case "guard":
      return 23;
    case "light":
      return 24;
  }
}
export function holdPoint(id: number, pose: Pose, f: number) {
  if (id === 1) return handForFishing(pose, f);
  const j = select(0, 0, pose, f);
  return j === 20 ? [26, -40] : j === 19 ? [13, -45] : [14, -29];
}
export function paintRole(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  id: number,
  dir: number,
  t: number,
  pose: Pose,
  f: number,
  size: number,
  external: boolean,
) {
  if (id === 1) return paintLan(c, x, y, dir, t, pose, f, size, external);
  const img = atlases.get(id);
  if (!img) return false;
  const d = Math.min(dir, 8 - dir);
  const j = select(d, t, pose, f);
  const [l, top, r, bt, footX, footY, height] = frameData[id][j];
  const originalWidth = id === 2 || id === 3 ? 1247 : id === 5 ? 1246 : 1254;
  const originalHeight = id === 2 || id === 3 ? 1261 : id === 5 ? 1262 : 1254;
  const sx = img.width / originalWidth;
  const sy = img.height / originalHeight;
  const h = j === 15 ? 72 : 82;
  const z = Math.min(h / height, 97 / (r - l));
  const pulse = Math.sin(Math.PI * f);
  const shift = pose === "strike" ? pulse * 5 : 0;
  const up =
    pose === "walk"
      ? -Math.abs(Math.sin((t * 7.7 * Math.PI) / 2)) * 3
      : pose === "light"
        ? -5 * pulse
        : pose === "pick"
          ? -3 * pulse
          : -0.65 * Math.sin(t * 3);
  c.save();
  c.translate(x, y);
  c.scale(dir > 4 ? -size : size, size);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.beginPath();
  c.ellipse(0, -1, 16, 2.6, 0, 0, 7);
  c.fillStyle = "#20142249";
  c.fill();
  c.translate(shift, up);
  c.drawImage(
    img,
    l * sx,
    top * sy,
    (r - l) * sx,
    (bt - top) * sy,
    (l - footX) * z,
    (top - footY) * z,
    (r - l) * z,
    (bt - top) * z,
  );
  if (!external && ["fish", "cast", "reel"].includes(pose)) {
    const [a, b] = holdPoint(id, pose, f);
    c.beginPath();
    c.moveTo(a, b);
    c.quadraticCurveTo(37, -81, 50, -70);
    c.lineWidth = 1.6;
    c.strokeStyle = "#7b4928";
    c.stroke();
    c.beginPath();
    c.moveTo(50, -70);
    c.lineTo(54, -23);
    c.lineWidth = 0.6;
    c.strokeStyle = "#718794";
    c.stroke();
    c.beginPath();
    c.ellipse(54, -23, 1.6, 2.6, 0, 0, 7);
    c.fillStyle = "#ef512e";
    c.fill();
  }
  if (pose === "light" || pose === "strike") {
    const glow = c.createRadialGradient(29, -51, 2, 29, -51, 11 + pulse * 7);
    glow.addColorStop(0, "#fff7b6bb");
    glow.addColorStop(1, "#ffe37400");
    c.fillStyle = glow;
    c.fillRect(8, -72, 42, 42);
  }
  c.restore();
  return true;
}
