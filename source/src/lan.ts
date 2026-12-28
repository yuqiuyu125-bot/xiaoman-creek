import type { Pose } from "./hero.ts";
import { readSprite } from "./image.ts";

// Each frame is anchored to the ground under the torso, not the centre of the tail.
// Coordinates are in pixels on the original four-column texture atlases.
const walkFeet = [
  [164, 265],
  [434, 267],
  [709, 267],
  [985, 267],
  [177, 543],
  [457, 544],
  [729, 542],
  [999, 543],
  [180, 823],
  [455, 823],
  [733, 823],
  [1014, 823],
  [169, 1102],
  [446, 1102],
  [724, 1102],
  [998, 1104],
  [166, 1387],
  [443, 1387],
  [721, 1387],
  [997, 1387],
];
const actionFeet = [
  [183, 308],
  [496, 308],
  [808, 308],
  [1121, 308],
  [179, 614],
  [488, 614],
  [805, 614],
  [1152, 614],
  [162, 917],
  [470, 923],
  [789, 917],
  [1112, 928],
  [183, 1243],
  [470, 1243],
  [792, 1243],
  [1108, 1245],
];
type Sprite = {
  sheet: HTMLCanvasElement | HTMLImageElement;
  sx: number;
  sy: number;
  l: number;
  r: number;
  top: number;
  bottom: number;
  x: number;
  y: number;
};
let stride: Sprite[] = [],
  acts: Sprite[] = [];
async function atlas(
  webp: string,
  color: string,
  width: number,
  feet: number[][],
  rows: number[],
) {
  const sheet = await readSprite(webp, color);
  const sx = sheet.width / width;
  const sy = sheet.height / rows[rows.length - 1];

  return feet.map(([x, y], j) => {
    const col = j % 4,
      row = Math.floor(j / 4);
    return {
      sheet,
      sx,
      sy,
      l: Math.round((col * width) / 4),
      r: Math.round(((col + 1) * width) / 4),
      top: rows[row],
      bottom: rows[row + 1],
      x,
      y,
    };
  });
}
let loading: Promise<void> | undefined;
export function prepareLan() {
  if (!loading)
    loading = Promise.all([
      atlas(
        "./lan-walk.webp",
        "./lan-walk-color.jpg",
        1122,
        walkFeet,
        [0, 278, 554, 834, 1114, 1402],
      ),
      atlas(
        "./lan-acts.webp",
        "./lan-acts-color.jpg",
        1254,
        actionFeet,
        [0, 314, 623, 936, 1254],
      ),
    ])
      .then(([a, b]) => {
        stride = a;
        acts = b;
      })
      .catch((e) => {
        loading = undefined;
        throw e;
      });
  return loading;
}

export function handForFishing(pose: Pose, f: number) {
  if (pose === "cast" && f < 0.28) return [17, -47];
  if (pose === "cast" && f < 0.84) return [24, -47];
  if (pose === "reel" && f < 0.86) return [9, -48];
  return [14, -28];
}
export function paintLan(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  t: number,
  pose: Pose,
  f: number,
  size: number,
  externalRod: boolean,
) {
  if (!acts.length) return false;
  const d = Math.min(dir, 8 - dir);
  const gait = [0, 1, 2, 3];
  const cycle = t % 8,
    strideIndex = Math.floor(t * 7.8) % 4;
  const walking = pose === "walk";
  const pulse = Math.sin(f * Math.PI);
  let frame: Sprite = acts[0];
  let z = 82 / 298,
    up = 0,
    shift = 0;
  if (walking || (pose === "idle" && d !== 0)) {
    frame = stride[d * 4 + (walking ? gait[strideIndex] : 0)];
    z = 82 / 258;
    if (walking) up = -Math.abs(Math.sin((t * 7.8 * Math.PI) / 2)) * 2.3;
  } else
    switch (pose) {
      case "idle":
        frame =
          acts[
            cycle > 6.45 && cycle < 7.7
              ? 3
              : cycle > 4.78 && cycle < 5.65
                ? 2
                : (cycle > 2.37 && cycle < 2.55) ||
                    (cycle > 4.6 && cycle < 4.78)
                  ? 1
                  : 0
          ];
        break;
      case "plant":
        frame = acts[8];
        break;
      case "water":
        frame = acts[9];
        break;
      case "pick":
        frame = acts[f < 0.45 ? 10 : 11];
        if (f > 0.45) up = -Math.sin(((f - 0.45) / 0.55) * Math.PI) * 3;
        break;
      case "cast":
        frame = acts[f < 0.28 ? 4 : f < 0.84 ? 5 : 6];
        break;
      case "fish":
        frame = acts[6];
        break;
      case "reel":
        frame = acts[f < 0.86 ? 7 : 6];
        break;
      case "strike":
        frame = acts[f > 0.16 && f < 0.78 ? 13 : 12];
        shift = pulse * 7;
        break;
      case "guard":
        frame = acts[14];
        break;
      case "light":
        frame = acts[15];
        up = -4 * pulse;
        break;
    }
  if (pose === "idle" || pose === "fish") up = -0.65 * Math.sin(t * 2.9);
  c.save();
  c.translate(x, y);
  c.scale(dir > 4 ? -size : size, size);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.beginPath();
  c.ellipse(0, -1, 15, 2.4, 0, 0, 2 * Math.PI);
  c.fillStyle = "#2419313a";
  c.fill();
  c.translate(shift, up);
  const w = frame.r - frame.l,
    h = frame.bottom - frame.top;
  c.drawImage(
    frame.sheet,
    frame.l * frame.sx,
    frame.top * frame.sy,
    w * frame.sx,
    h * frame.sy,
    (frame.l - frame.x) * z,
    (frame.top - frame.y) * z,
    w * z,
    h * z,
  );
  if (!externalRod && ["cast", "reel", "fish"].includes(pose)) {
    const [a, b] = handForFishing(pose, f);
    const tip = pose === "cast" && f < 0.28 ? 15 : 52;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(a, b);
    c.quadraticCurveTo(tip - 6, -80, tip, -72);
    c.strokeStyle = "#644032";
    c.lineWidth = 1.9;
    c.stroke();
    c.lineWidth = 0.65;
    c.strokeStyle = "#f8cf76";
    c.stroke();
    c.beginPath();
    c.moveTo(tip, -72);
    c.lineTo(57, -21);
    c.strokeStyle = "#65878d";
    c.stroke();
    c.fillStyle = "#ed6042";
    c.beginPath();
    c.ellipse(57, -21, 1.6, 2.8, 0, 0, 7);
    c.fill();
  }
  if (pose === "water" || pose === "plant") {
    for (let j = 0; j < 4; j++) {
      const k = (f * 2 + j / 4) % 1;
      c.fillStyle = pose === "water" ? "#8aebff" : "#ffcd78";
      c.beginPath();
      c.ellipse(
        (pose === "water" ? 26 : 28) + k * 6,
        -19 + 18 * k * k,
        1,
        1.5,
        0,
        0,
        7,
      );
      c.fill();
    }
  }
  if (pose === "light" || pose === "strike") {
    const glow = c.createRadialGradient(33, -50, 1, 33, -50, 13 + 5 * pulse);
    glow.addColorStop(0, "#fffabbcc");
    glow.addColorStop(1, "#ffb23400");
    c.fillStyle = glow;
    c.fillRect(13, -70, 40, 40);
  }
  c.restore();
  return true;
}
