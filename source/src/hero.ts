import { paintPortrait, paintRole } from "./roles.ts";
export type Pose =
  | "idle"
  | "walk"
  | "plant"
  | "water"
  | "pick"
  | "fish"
  | "cast"
  | "reel"
  | "strike"
  | "guard"
  | "light";
// Direction clockwise from south toward the right. Origin at the feet.
export function paintHero(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  id: number,
  dir: number,
  t: number,
  pose: Pose = "idle",
  phase = 0,
  scale = 1,
  externalRod = false,
) {
  if (id) {
    if (!paintRole(c, x, y, id, dir, t, pose, phase, scale, externalRod))
      paintPortrait(c, x, y, id, scale);
    return;
  }
  const side = Math.min(dir, 8 - dir),
    back = side >= 3,
    profile = side === 2,
    tilt = [0, 5, 12, 5, 0][side],
    sign = dir > 4 ? -1 : 1;
  const farmer = id === 0,
    whale = id >= 1 && id <= 6 && id !== 4,
    dragon = id === 4,
    yellow = id === 7 || id === 8,
    boy = id === 9,
    lady = id === 10,
    long = whale || dragon || lady;
  const walk = pose === "walk",
    step = walk ? Math.sin(t * 12) : 0,
    breath = Math.sin(t * 3),
    wave = Math.sin(t * 3.8 + 1) * 1.4 + step;
  const pulse = Math.sin(Math.PI * phase),
    work = ["plant", "water", "pick"].includes(pose),
    fish = ["fish", "cast", "reel"].includes(pose),
    battle = ["strike", "guard", "light"].includes(pose);
  const ink = yellow ? "#72442c" : lady || farmer ? "#53333a" : "#302c4c",
    cream = "#fff9eb",
    gold = "#ffcd65",
    skin = "#ffdfc9";
  const hair = [
    "#693827",
    "#253b78",
    "#1d2c61",
    "#34477d",
    "#f7f7ff",
    "#b4ebf7",
    "#c8c2fc",
    "",
    "",
    "#252435",
    "#452736",
  ][id];
  const ends = [
    "#46242a",
    "#389ac5",
    "#596eee",
    "#78c4fc",
    "#c8a5f1",
    "#589fd7",
    "#8178cc",
    "",
    "",
    "#141b25",
    "#995658",
  ][id];
  const coat = [
    "#4a86a0",
    "#224365",
    "#26365e",
    "#95c8ee",
    "#ab87db",
    "#38aca6",
    "#9364be",
    "#ffcd3c",
    "#313541",
    "#4d6653",
    "#f4bb8f",
  ][id];
  const accent = [
    gold,
    "#77e4e0",
    gold,
    "#ef7467",
    "#6b4db4",
    "#137876",
    gold,
    "#659448",
    "#ab3143",
    "#e3ad65",
    "#ffdf85",
  ][id];
  type Color = string | CanvasGradient;
  function grad(top: number, bottom: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function fill(p: Path2D, col: Color, w = 0, edge = ink) {
    c.fillStyle = col;
    c.fill(p);
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = edge;
      c.stroke(p);
    }
  }
  function o(a: number, b: number, r: number, h: number, col: Color, w = 0) {
    const p = new Path2D();
    p.ellipse(a, b, r, h, 0, 0, Math.PI * 2);
    fill(p, col, w);
  }
  function d(path: string, col: Color, w = 1.2) {
    fill(new Path2D(path), col, w);
  }
  function line(path: string, col = ink, w = 1) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke(new Path2D(path));
  }
  function at(a: number, b: number, fn: () => void, angle = 0, z = 1) {
    c.save();
    c.translate(a, b);
    c.rotate(angle);
    c.scale(z, z);
    fn();
    c.restore();
  }
  function pair(fn: (i: number) => void) {
    for (const i of [-1, 1]) {
      c.save();
      c.scale(i, 1);
      fn(i);
      c.restore();
    }
  }
  function star(a: number, b: number, size: number, col = gold) {
    at(
      a,
      b,
      () =>
        d("M0 -5 Q.6 -.7 4 0 Q.6 .7 0 5 Q-.6 .7 -4 0 Q-.6 -.7 0 -5", col, 0),
      0,
      size / 5,
    );
  }
  function flower(a: number, b: number, z = 1) {
    at(
      a,
      b,
      () => {
        for (let i = 0; i < 5; i++) {
          c.rotate(1.257);
          o(0, -2.3, 1.7, 2.5, cream, 0.45);
        }
        o(0, 0, 1.65, 1.65, gold, 0.6);
      },
      0,
      z,
    );
  }
  function bow(a: number, b: number, col: string, z = 1) {
    at(
      a,
      b,
      () => {
        pair(() => d("M0 0 Q9 -8 6 0 Q9 8 0 0", col, 0.8));
        o(0, 0, 1.9, 2.1, gold, 0.7);
      },
      0,
      z,
    );
  }
  c.save();
  c.lineJoin = c.lineCap = "round";
  c.translate(x, y);
  c.scale(scale * sign, scale);
  o(0, -1, 21, 3.8, "#291c3560");
  // The far and near feet separate in profile.
  pair((i) => {
    at(
      (profile ? 2 : 7) + step * 5 + i * (battle ? -pulse * 2 : 0),
      -Math.max(0, i * step) * 5,
      () => {
        const boot = yellow
          ? "#935228"
          : lady
            ? "#c47752"
            : boy
              ? cream
              : farmer
                ? "#93432b"
                : coat;
        d(
          "M-4 -18H4L3 -4H-4Z",
          boy || farmer
            ? "#35465f"
            : id === 8
              ? "#343039"
              : yellow
                ? gold
                : cream,
        );
        d("M-5 -9H4L5 -6Q10 -5 8 -1Q6 0 -5 -1Z", boot, 1.3);
        line("M-4 -2H7", yellow ? ink : cream, 0.8);
        if (long && !lady) {
          o(0, -9, 5, 2, cream, 0.8);
          o(3, -8, 1.4, 1.4, accent);
        }
      },
    );
  });
  c.translate(
    (work ? 4 : pose === "strike" ? 6 : 0) * pulse,
    breath * 0.55 - Math.abs(step) * 2 + (work ? 4 * pulse : 0),
  );
  c.rotate(
    (work ? 0.21 : pose === "strike" ? 0.15 : pose === "reel" ? -0.11 : 0) *
      pulse +
      step * 0.025,
  );
  const lock = grad(-73, -13, hair || gold, hair || gold, ends || gold);
  function tail() {
    if (!whale && !dragon) return;
    at(
      back ? 0 : -7,
      -17,
      () => {
        if (dragon) {
          d(
            "M3 -4C-10 4 -30 10 -33 -13Q-20 -3 0 -14Z",
            grad(-10, 5, "#bd98ef", "#8e67cb"),
          );
          line("M-26 -6Q-19 2 -5 -4", cream, 1.8);
          star(-29, -10, 4);
        } else {
          d(
            "M3 -1Q-14 5 -24 -2Q-32 1 -35 -6L-28 -7Q-34 -14 -30 -18Q-24 -17 -22 -9Q-11 -5 -1 -12Z",
            grad(-14, 0, ends, hair),
          );
          line("M-30 -15Q-25 -10 -25 -6L-32 -5", "#fff9", 1);
          star(-18, -5, 2, cream);
        }
      },
      wave * 0.09,
    );
  }
  function mane() {
    if (!long) return;
    at(
      -tilt * 0.4,
      0,
      () => {
        d(
          "M-21 -55Q-19 -70 0 -68Q24 -70 22 -45Q22 -35 28 -30Q33 -23 28 -20Q28 -17 32 -19Q31 -10 20 -14Q18 -7 10 -13Q0 -8 -8 -13Q-24 -8 -23 -16Q-31 -12 -32 -20Q-25 -17 -28 -25Q-29 -31 -24 -36Z",
          lock,
        );
        pair(() => {
          line(
            "M14 -51Q14 -39 21 -32T21 -17M11 -38Q18 -27 13 -17",
            "#fff4",
            1.35,
          );
          line("M23 -33Q32 -20 23 -20", ends, 1.5);
        });
      },
      wave * 0.04,
    );
  }
  if (!back) tail();
  if (!back) mane();
  if (dragon)
    pair(() =>
      at(
        14,
        -28,
        () =>
          d(
            "M0 0Q17 -19 21 5Q16 1 12 8Q8 3 2 10Z",
            grad(-7, 9, "#ebdeff", "#a481e3"),
          ),
        wave * 0.065,
      ),
    );
  const handY = fish
    ? -27 - pulse * 5
    : battle
      ? -24 - 9 * pulse
      : work
        ? -20 + 5 * pulse
        : -19;
  function arms(front: boolean) {
    for (const i of [-1, 1]) {
      if ((i === 1 || side === 0 || side === 4) !== front) continue;
      const raised = i === 1 && (fish || work || battle);
      const a = raised
        ? 18 + 4 * pulse
        : (profile ? i * 4 : yellow ? 19 * i : 15 * i) - step * i * 4;
      const b = raised ? handY : -19 + i * step * 2;
      const arm = "M" + (profile ? 1 : 11 * i) + " -31L" + a + " " + b;
      line(arm, ink, 10.6);
      line(arm, farmer ? cream : lady ? skin : coat, 8.2);
      o(a, b + 1, 3.4, 3.4, yellow ? "#ab622f" : skin, 1);
      if (!lady && !yellow) o(a, b - 2, 4.8, 2.3, cream, 0.8);
    }
  }
  arms(false);
  if (yellow) {
    d(
      "M-16 -48Q-26 -20 -15 -13Q0 -6 15 -13Q25 -22 16 -48Z",
      grad(-44, -10, "#fca62b", "#ffde46", "#f59713"),
    );
    o(tilt * 0.42, -23, 12, 10, "#fff2bd");
    if (id === 8) {
      d(
        "M-15 -42L0 -19L15 -42Q24 -24 18 -12L3 -13L0 -18L-5 -12H-18Q-23 -26 -15 -42Z",
        coat,
      );
      d("M-11 -39H12L0 -16Z", cream);
      d("M-3 -37H3L2 -33L4 -25L0 -21L-4 -25L-2 -33Z", accent, 0.7);
      line(
        "M-12 -37L-15 -31L-10 -30L-13 -28L-4 -16M12 -37L15 -31L10 -30L13 -28L4 -16",
        "#9394a3",
      );
      star(12, -28, 3);
    } else pair(() => d("M0 -37Q14 -45 19 -34Q8 -26 0 -37", accent));
  } else {
    const outfit = grad(-34, -10, coat, coat, "#25233f");
    if (lady) {
      d(
        "M-11 -35L-9 -25Q-17 -19 -22 -7Q-1 0 23 -7Q14 -20 9 -25L12 -35Z",
        grad(-35, -4, "#f1ae8c", "#ffdfa1", "#dd827b"),
      );
      pair(() => {
        line("M5 -24L11 -6M7 -22L17 -8", cream, 0.8);
        star(4, -10, 2.4, cream);
        star(13, -14, 2.8);
      });
      line("M-11 -25Q0 -21 11 -25", gold, 2);
    } else if (farmer || boy) {
      d("M-13 -35H13L15 -13Q0 -10 -15 -13Z", farmer ? coat : cream);
      if (boy) {
        pair(() => {
          d("M5 -34H14L16 -12H6Z", coat);
          line("M5 -34L11 -29L8 -27L10 -24L6 -18", "#adba89");
        });
        line("M-5 -34L1 -21L6 -34");
        o(1, -21, 1.6, 2.6, gold, 0.6);
      } else {
        line("M-12 -34L11 -19", "#873829", 3);
        d("M4 -24L16 -22L15 -14Q9 -10 3 -16Z", "#ae4427");
        o(10, -20, 1.4, 1.4, gold);
      }
    } else {
      d("M-11 -35L-19 -12Q0 -6 19 -12L11 -35Z", outfit);
      line("M-17 -13Q0 -8 17 -13", cream, 3);
      if (id === 1) {
        d("M-6 -33L-11 -16Q0 -10 11 -16L6 -33Z", cream, 0.8);
        flower(1, -19, 0.68);
      } else {
        line("M0 -29V-13", cream, 1.7);
        for (const h of [-24, -19]) {
          line("M-3 " + h + "h6", gold, 1.6);
          o(2, h, 1.2, 1.2, gold, 0.6);
        }
      }
      if (id === 5) {
        line("M-10 -33L10 -19", "#7a402d", 2.2);
        d("M5 -24H16V-15H5Z", "#d29150");
        flower(10, -20, 0.65);
      }
      o(0, -32, 14, 4.5, cream, 1);
      bow(0, -29, accent, 0.82);
    }
  }
  arms(true);
  if (back) mane();
  if (back) tail();
  // Head, side fins, eyes and individual hairstyles.
  at(tilt * 0.19, breath * 0.28, () => {
    if (!yellow) o(0, -52, profile ? 21 : 23, 21, lock, 1.5);
    if (whale)
      pair((i) => {
        if (!profile || i < 0) {
          d("M19 -55Q24 -51 32 -52Q28 -42 20 -46Z", ends);
          line("M22 -47L28 -49", cream, 1.4);
        }
      });
    if (yellow) {
      d(
        "M-20 -47C-24 -60 -18 -72 -7 -71Q1 -74 9 -70C23 -70 23 -48 18 -42Q5 -32 -15 -39Z",
        grad(-72, -37, "#fff792", "#ffcf30", "#ffab21"),
        1.5,
      );
      pair(() => line("M12 -67Q17 -60 16 -53", "#db8c29", 1.5));
      at(
        0,
        -69,
        () => {
          d(
            "M-1 0Q-16 1 -16 -8Q-4 -9 0 0M0 0Q3 -14 13 -11Q11 -1 0 0",
            "#76a649",
          );
          line("M0 0L8 -8M0 0L-12 -6", "#e6ea82");
        },
        wave * 0.07,
      );
    } else if (!back) {
      o(
        tilt * 0.62,
        -49,
        profile ? 15 : 19.8,
        16.2,
        grad(-60, -33, "#eba891", "#ffe7d2", "#ffeddd"),
        1,
      );
    }
    if (!back) {
      const blink = t > 0 && (t + id * 0.19) % 3.9 < 0.14;
      for (const i of [-1, 1]) {
        if (profile && i > 0) continue;
        const a = profile ? 13 : tilt + i * (yellow ? 9 : 8.6),
          h = yellow ? -51 : -46.5;
        at(
          a,
          h,
          () => {
            o(2 * i, 4.5, 3.6, 1.6, "#f4828077");
            if (blink) {
              line("M-3 0Q0 2 3 0", ink, 1.6);
              return;
            }
            if (yellow) {
              o(0, 0, 3.6, 4.3, "#4c481b", 1);
              o(0, 0.7, 2.8, 3.2, "#29232d");
              o(-0.9, -1.3, 1.15, 1.3, cream);
              return;
            }
            o(0, 0, 4.5, 5.4, "#fffdfa");
            o(
              0.35,
              0,
              3.8,
              5,
              grad(
                -4.5,
                5,
                ink,
                ink,
                dragon
                  ? "#a86be3"
                  : whale
                    ? "#51baf5"
                    : boy
                      ? "#739a87"
                      : "#c97443",
              ),
              0.5,
            );
            o(0.4, -0.6, 1.7, 3, ink);
            o(-1, -2.1, 1.45, 1.6, "white");
            o(1.8, 1.9, 0.8, 0.8, cream);
            line("M-4 -2Q0 -7 4 -2", ink, 1.9);
            if (long) line("M" + 3 * i + " -3l" + 2 * i + " -1", ink, 1.25);
          },
          0,
          side === 1 && i > 0 ? 0.85 : 1,
        );
      }
      if (!profile)
        at(tilt, yellow ? -44 : -39.5, () => {
          if (yellow) d("M-3 0Q0 1 3 0Q0 5 -3 0", "#c15a41", 0.85);
          else line(boy ? "M-1 0H2" : "M-1.7 0Q0 1.8 1.7 0", "#964846", 1);
        });
      if (!yellow) {
        at(tilt * 0.57, 0, () => {
          if (boy)
            d(
              "M-22 -49L-26 -56L-21 -55L-24 -65L-18 -63L-19 -71L-10 -69L-4 -76L1 -71L13 -75L12 -70L22 -67L19 -64L24 -58L21 -54L20 -45L15 -55L14 -51L9 -58L4 -49L4 -55L-5 -50L-2 -60L-12 -52L-13 -56L-19 -44Z",
              lock,
            );
          else if (lady)
            d(
              "M-21 -40Q-26 -66 -9 -70Q10 -79 19 -63Q23 -58 20 -44Q18 -54 10 -56L-1 -62Q-4 -53 -16 -52Z",
              lock,
            );
          else
            d(
              "M-21 -45Q-26 -69 -6 -72Q16 -76 21 -58L20 -44Q15 -51 13 -58L11 -53L6 -60Q7 -54 3 -50Q-2 -51 -5 -59Q-7 -55 -14 -53L-14 -57Z",
              lock,
              1,
            );
          pair((i) => {
            if (profile && i === 1) return;
            line("M6 -68Q13 -67 16 -60", "#ffffff47", 1.7);
            o(10, -62, 1.5, 2, "#ffffff50");
            if (long)
              d(
                "M19 -58Q20 -44 15 -40Q17 -36 22 -38Q18 -33 16 -30Q28 -36 23 -48L22 -55",
                lock,
                0.8,
              );
          });
        });
      }
    } else if (!yellow) pair(() => line("M4 -69Q17 -62 13 -47", "#fff3", 1.4));
    switch (id) {
      case 0:
        d("M-24 -61Q-20 -81 -3 -80Q18 -81 23 -61Z", "#f2b445");
        line("M-21 -65Q0 -68 21 -65", "#b14930", 3);
        o(0, -60, 32, 4, grad(-64, -56, "#ffef89", "#dfa24a"), 1.6);
        d(
          "M-16 -65Q-28 -65 -28 -74Q-19 -75 -16 -65M-16 -65Q-16 -76 -8 -77Q-7 -70 -16 -65",
          "#87b753",
        );
        break;
      case 1:
        line("M-20 -60Q-16 -79 16 -69", cream, 2.5);
        at(
          -16,
          -67,
          () => {
            bow(0, 0, accent, 1.25);
            flower(0, 0, 0.8);
          },
          -0.58,
        );
        break;
      case 2:
        d("M-23 -64L-25 -74L2 -79L21 -72L20 -64Q0 -69 -23 -64Z", coat);
        line("M-21 -67Q0 -73 20 -67", gold, 1.4);
        d("M-19 -65Q-11 -57 17 -65Q3 -69 -19 -65", ink);
        star(-4, -73, 4);
        break;
      case 3:
        d("M-23 -61Q-20 -84 8 -78Q24 -75 21 -62Q0 -71 -23 -61", "#cd5142");
        line("M-21 -63Q0 -72 20 -64", cream, 5);
        o(-11, -77, 5, 5, cream, 1);
        flower(16, -63, 0.95);
        break;
      case 4:
        pair(() => {
          d(
            "M13 -66Q15 -78 24 -81Q20 -72 25 -68Q24 -60 13 -66",
            grad(-79, -64, "#ffdd92", "#bd7fdd"),
          );
          line("M16 -73L21 -72M15 -69L23 -67", cream, 1.4);
        });
        flower(-18, -63);
        star(0, -65, 3.5);
        if (!back && pose === "idle" && t % 8 > 6.3) {
          for (const i of [-1, 1]) o(i * 8 + tilt, -46, 5, 4, cream, 1);
          o(tilt, -39, 3, 1.7, "#b06073", 0.6);
          o(tilt - 1, -36, 1.1, 2.8, "#74d7ef", 0.5);
        }
        break;
      case 5:
        d(
          "M-22 -62Q-22 -74 -12 -74Q-2 -81 11 -75Q24 -74 22 -62Q-1 -69 -22 -62",
          cream,
        );
        line("M-21 -64Q0 -70 21 -64", coat, 2);
        d(
          "M-12 -66Q-25 -65 -23 -74Q-16 -74 -12 -66M-12 -66Q-12 -76 -5 -75Q-4 -68 -12 -66",
          "#69b564",
        );
        flower(-12, -66, 0.8);
        break;
      case 6:
        o(-6, -72, 12, 7, hair, 1);
        line("M-17 -68L3 -76", gold, 2);
        for (let j = 0; j < 4; j++)
          o(-20 + j * 2, -57 + j * 4, 1.4, 1.5, gold, 0.45);
        flower(-19, -61, 1.1);
        star(-13, -41, 3);
        break;
      case 10:
        o(0, -72, 11, 7, hair, 1);
        line("M-10 -72Q0 -68 11 -72", gold, 1.5);
        flower(-10, -70, 0.85);
        pair(() => {
          line("M20 -46V-36", gold, 1.1);
          star(20, -36, 3);
        });
    }
  });
  if (work || fish || battle) {
    const hx = 18 + 4 * pulse;
    at(
      hx,
      handY,
      () => {
        if (pose === "water") {
          o(0, 0, 7, 6, "#69aec8", 1);
          d("M4 0L15 -4L16 0L6 5Z", "#4a8eaa");
          line("M-4 -4Q-10 -13 3 -5", ink, 2);
          for (let j = 0; j < 3; j++)
            o(
              18 + j * 2,
              2 + ((phase * 15 + j * 5) % 14),
              1,
              2,
              "#90eaff",
              0.4,
            );
        }
        if (pose === "plant") {
          d("M-4 -5H5V5H-4Z", gold);
          for (let j = 0; j < 3; j++)
            o(
              5 + phase * 11,
              3 + phase * (8 + j * 4),
              1.3,
              1.6,
              "#ffdb82",
              0.6,
            );
        }
        if (pose === "pick") {
          o(6, 0, 6, 6, "#ff6756", 1);
          d("M6 -4Q0 -13 10 -9L7 -4", "#6caa44");
        }
        if (fish && !externalRod) {
          line("M-4 5L18 -26", "#523224", 2.2);
          line("M-2 2L18 -26", gold, 0.8);
          o(2, 0, 2, 2, "#a6cecc", 0.8);
        }
        if (battle) {
          if (pose === "guard") {
            d("M-6 -8L3 -13L12 -8V2L3 9L-6 2Z", "#73e59e", 1.6);
            star(3, -3, 6, cream);
          } else {
            line("M-2 6L8 -22", "#723e27", 3.2);
            line("M-2 6L8 -22", gold, 1.4);
            o(8, -23, 5, 5, accent, 1);
            star(8, -23, 5, cream);
          }
        }
        o(-2, 1, 3, 3, yellow ? "#f1ad18" : skin, 1);
      },
      pose === "strike"
        ? pulse * 1.7 - 0.5
        : pose === "cast"
          ? -1.15 * (1 - phase)
          : pose === "reel"
            ? -0.45 * pulse
            : pose === "water"
              ? 0.46 * pulse
              : 0,
    );
    if (battle) {
      if (pose === "strike")
        at(
          hx,
          handY,
          () => d("M1 -32 Q47 -11 15 19Q37 -10 1 -32", "#fff6b9dd", 0),
          0,
          0.65 + pulse * 0.35,
        );
      if (pose === "light") o(0, -36, 31 + 10 * pulse, 40, "#ffdf6b44", 0.55);
      for (let j = 0; j < 6; j++)
        star(
          19 + j * 4,
          -48 + ((j * 17) % 41) - pulse * 12,
          1 + 3 * pulse,
          cream,
        );
    }
  }
  c.restore();
}
