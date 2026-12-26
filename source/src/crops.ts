// Each motif is centred on the face of a seed packet. Colours 1–3
// follow the crop, while stems, outlines and reflections share a palette.
type Sprite = [string, string, string, string[]];
const motifs: Sprite[] = [
  [
    "#c33556",
    "#f56a7a",
    "#fff4df",
    [
      "...g..Gg.",
      "..gLGgLg.",
      "...gGg...",
      "..#11#...",
      ".#3221#..",
      ".#3221#..",
      "#3332#...",
      "#33##....",
      "###......",
    ],
  ],
  [
    "#98582d",
    "#dc994f",
    "#ffe698",
    [
      "....####..",
      "...#3322#.",
      "..#332121#",
      ".###22211#",
      "#332#111#.",
      "#3222###..",
      "#2211#....",
      ".####.....",
    ],
  ],
  [
    "#ae2b32",
    "#f34739",
    "#ff9670",
    [
      "...G.L.g.",
      "..ggGLg..",
      ".##ggg##.",
      "#3322222#",
      "#32w22w1#",
      "#222w221#",
      ".#2w221#.",
      ".#2211#..",
      "..#11#...",
      "...##....",
    ],
  ],
  [
    "#387126",
    "#80b52d",
    "#def35a",
    [
      ".......gG.",
      ".....ggg..",
      "....g32g..",
      "...g23g2g.",
      "..g32g21g.",
      ".g23g21g..",
      ".g3g21g...",
      "g2g11g....",
      "ggggg.....",
    ],
  ],
  [
    "#20572f",
    "#409448",
    "#8acd4b",
    [
      ".......Gg.",
      "....gggg..",
      "...g332g..",
      "..g3322g..",
      "..g3221g..",
      ".g3221g...",
      "g3221g....",
      "g221g..y..",
      "g11g..yyy.",
      ".gg....y..",
    ],
  ],
  [
    "#ad3223",
    "#f05426",
    "#ff9763",
    [
      "....G....",
      "..ggGgg..",
      ".##gGg##.",
      "#33g2g22#",
      "#3w22221#",
      "#3222221#",
      "#2222221#",
      ".##111##.",
      "...###...",
    ],
  ],
  [
    "#c37e20",
    "#ffca35",
    "#fff397",
    [
      "......##..",
      ".....#32#.",
      "....#3232#",
      "..g#32321#",
      "..gG2321#.",
      ".gLGG21g..",
      ".gGLGggGg.",
      "gGgGGGGg..",
      "gggggg....",
    ],
  ],
  [
    "#195638",
    "#449636",
    "#bbda48",
    [
      "....gGg..",
      "..ggggg..",
      ".g31313g.",
      "g3131313g",
      "g2131312g",
      "g2121212g",
      "g2121212g",
      ".g21212g.",
      "..ggggg..",
    ],
  ],
  [
    "#226338",
    "#58a038",
    "#ade453",
    [
      "....gg...",
      "...g32g..",
      ".ggg32gg.",
      "g32g32g3g",
      "g32232g2g",
      ".g23232g.",
      "..g232g..",
      "...ggg...",
    ],
  ],
  [
    "#752847",
    "#bd4566",
    "#f18c89",
    [
      ".......##.",
      ".....##2#.",
      "...##332#.",
      "..#332221#",
      ".#332221#.",
      ".#22211#..",
      "#2211##...",
      "#11##.....",
      "###.......",
    ],
  ],
  [
    "#995625",
    "#e49c42",
    "#ffd983",
    [
      ".....###..",
      "....#323#.",
      "...#32321#",
      "...#2321#.",
      "..#3211#..",
      ".##21##...",
      "#3322##...",
      "#23221#...",
      "#1211#....",
      ".####.....",
    ],
  ],
  [
    "#b34812",
    "#f78918",
    "#ffbe3b",
    [
      ".....Gg...",
      "....gg....",
      "..######..",
      ".#331331#.",
      "#32133212#",
      "#32123212#",
      "#22122211#",
      ".##1111##.",
      "...####...",
    ],
  ],
  [
    "#549548",
    "#a8cc5a",
    "#ffffd0",
    [
      "...ggg...",
      ".gg121gg.",
      "g2122212g",
      "g1212121g",
      "g2133312g",
      ".g13331g.",
      "..g333g..",
      "...ggg...",
    ],
  ],
  [
    "#c54a0f",
    "#ff8424",
    "#ffbe45",
    [
      ".....g.Gg.",
      ".....gGg..",
      "....##gGGg",
      "...#332#g.",
      "..#33221#.",
      "..#2121#..",
      ".#3221#...",
      ".#21##....",
      "#21#......",
      "###.......",
    ],
  ],
  [
    "#174d38",
    "#2d8144",
    "#62b547",
    [
      "......ggg.",
      "..gg.g32g.",
      ".g2gg332g.",
      ".g2g3321g.",
      "g32g321g..",
      "g32121ggg.",
      ".g212232g.",
      "..g221gg..",
      ".G.ggg....",
    ],
  ],
  [
    "#2b5d22",
    "#569239",
    "#b1d847",
    [
      ".......gg.",
      ".....gg3g.",
      "...g.g32gg",
      "..g2g32gg.",
      "...g3322g.",
      ".gg32gg...",
      "..g322g...",
      ".g3gg.....",
      "gG........",
    ],
  ],
  [
    "#b66820",
    "#e99e2d",
    "#ffde68",
    [
      "....#....",
      "...#3#...",
      ".g.#3#.g.",
      ".gg#2#gg.",
      ".gG#3#Gg.",
      "..gG2Gg..",
      "...gGg...",
      "....G....",
    ],
  ],
];
type Context = CanvasRenderingContext2D;
function motif(g: Context, id: number, x: number, y: number) {
  const [a, b, c, rows] = motifs[id];
  const colors: Record<string, string> = {
    "#": "#573323",
    "1": a,
    "2": b,
    "3": c,
    g: "#245333",
    G: "#62a535",
    L: "#c1e85c",
    w: "#fff1a5",
    y: "#ffc629",
  };
  rows.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (colors[key]) {
        g.fillStyle = colors[key];
        g.fillRect(x + i - (row.length >> 1), y + j - (rows.length >> 1), 1, 1);
      }
    }),
  );
}
export function packet(canvas: HTMLCanvasElement, id: number) {
  const g = canvas.getContext("2d")!,
    ink = "#603e25";
  const r = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const trim = ["#d95349", "#d88b1d", "#d34454", "#609035"][id % 4];
  r(4, 22, 17, 1, "#b4916644");
  for (let y = 4; y < 22; y++) {
    const inset = y < 9 ? 5 : y < 14 ? 4 : 3;
    r(inset, y, 24 - inset * 2, 1, ink);
    if (y < 21) {
      r(inset + 1, y, 22 - inset * 2, 1, "#d09757");
      r(inset + 1, y, 20 - inset * 2, 1, y > 18 ? "#efc48a" : "#ffe7b3");
      r(inset + 1, y, 1, 1, "#fff9d5");
    }
  }
  if (id === 16) {
    r(7, 1, 10, 5, ink);
    r(8, 2, 8, 2, "#f4c37f");
    r(6, 5, 12, 2, "#9f4a24");
  } else {
    r(4, 1, 16, 5, ink);
    r(5, 2, 14, 3, trim);
    r(5, 2, 14, 1, "#ffffff77");
    r(11, 1, 2, 5, ink);
    r(12, 2, 1, 3, "#f3d289");
  }
  motif(g, id, 12, 13);
}

// One plant per harvest. The ground line is shared by all 32 silhouettes.
export function plant(g: Context, id: number, ripe: boolean) {
  g.save();
  g.translate(32, 26);
  const dark = "#183f2d",
    mid = "#488a35",
    lime = "#9fcf43",
    sun = "#e0ea71",
    white = "#fff5c8",
    earth = "#60331e",
    gold = "#ffbc20";
  const dot = (x: number, y: number, c: string, w = 1, h = 1) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function oval(x: number, y: number, w: number, h: number, c: string) {
    for (let i = -h; i <= h; i++) {
      const n = Math.round(w * Math.sqrt(1 - (i * i) / (h * h)));
      dot(x - n, y + i, c, 2 * n + 1);
    }
  }
  function line(x: number, y: number, u: number, v: number, c: string, w = 1) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y));
    for (let k = 0; k <= n; k++)
      dot(x + ((u - x) * k) / n, y + ((v - y) * k) / n, c, w, w);
  }
  // Tapered blades with a central rib. Width and direction shape each leaf.
  function blade(
    x: number,
    y: number,
    u: number,
    v: number,
    w: number,
    color = mid,
    tip = lime,
    cut = false,
  ) {
    const dx = u - x,
      dy = v - y,
      n = Math.max(1, Math.abs(dx), Math.abs(dy));
    for (let edge = 1; edge >= 0; edge--)
      for (let k = 1; k < n; k++) {
        const t = k / n,
          rad =
            Math.max(
              0,
              Math.round(w * Math.sin(Math.PI * t)) -
                (cut && k % 4 === 0 ? 2 : 0),
            ) + edge;
        const a = x + dx * t,
          b = y + dy * t - Math.sin(Math.PI * t);
        line(
          a - (dy * rad) / n,
          b + (dx * rad) / n,
          a + (dy * rad) / n,
          b - (dx * rad) / n,
          edge ? dark : color,
        );
      }
    line(x, y, u, v, tip);
  }
  function leaf(x: number, y: number, w = 4, h = 3) {
    oval(x, y, w, h, dark);
    oval(x, y - 0.4, w - 1, h - 1, mid);
    dot(x - w + 2, y - h + 1, lime, w, 1);
    dot(x - 1, y, sun, 2);
  }
  function stem(x: number, y: number, u = 0, v = 0) {
    line(u, v, x, y, dark, 3);
    line(u + 1, v, x + 1, y, lime);
  }
  function flower(x: number, y: number, c = white) {
    dot(x - 1, y - 2, c, 3, 5);
    dot(x - 2, y - 1, c, 5, 3);
    dot(x, y, "#e47617", 2, 2);
  }
  function sprig(x: number, y: number, sign: number) {
    line(x, y, x + sign * 4, y - 4, mid, 2);
    for (let k = 1; k <= 4; k++) {
      dot(x + sign * k - 1, y - k - 2, lime, 2, 2);
      dot(x + sign * k + sign, y - k, mid, 2);
    }
  }
  function curl(x: number, y: number, s: number) {
    line(x, y, x + 4 * s, y - 3, lime);
    dot(x + 4 * s, y - 5, lime, 1, 3);
    line(x + 4 * s, y - 5, x + s, y - 5, sun);
    dot(x + s, y - 4, lime, 1, 2);
    dot(x + 2 * s, y - 3, lime);
  }
  function melon(x: number, y: number, pumpkin: boolean) {
    const h = pumpkin ? 6 : 8;
    oval(x, y, 10, h + 1, pumpkin ? earth : dark);
    for (let k = -2; k <= 2; k++) {
      const j = x + 3 * k,
        rad = h - Math.abs(k);
      oval(j, y, 3, rad, pumpkin ? "#bd4b17" : "#246934");
      oval(j, y, 2, rad - 1, pumpkin ? "#f98a17" : "#7abb38");
      dot(j - 1, y - rad + 2, pumpkin ? "#ffd456" : "#cef05f", 2, 2);
    }
    if (pumpkin) {
      dot(x - 1, y - 8, dark, 3, 4);
      dot(x, y - 8, lime, 1, 3);
    }
  }
  const sides = [-1, 1];
  oval(0, 1, ripe ? 15 : 9, 2, "#512b1fc4");
  if (!ripe) {
    switch (id) {
      case 0:
        stem(0, -6);
        for (const s of sides) blade(1, -4, s * 7, -11, 2, mid, sun);
        break;
      case 1:
        stem(0, -7);
        leaf(1, -9);
        leaf(-5, -6, 4, 2);
        leaf(6, -5, 4, 2);
        break;
      case 2:
        stem(0, -4);
        for (const s of sides) blade(1, -3, s * 8, -7, 3);
        blade(1, -3, 1, -11, 3);
        break;
      case 3:
        stem(0, -13);
        curl(1, -12, 1);
        blade(1, -8, -6, -12, 2);
        blade(1, -4, 7, -7, 2);
        break;
      case 4:
        stem(0, -6);
        leaf(-4, -8, 5, 3);
        leaf(6, -8, 5, 3);
        dot(0, -6, sun, 2, 5);
        break;
      case 5:
        stem(0, -9);
        blade(1, -6, -8, -11, 2, mid, lime, true);
        blade(1, -7, 8, -13, 2);
        blade(1, -4, 5, -5, 1);
        break;
      case 6:
        blade(0, 0, -3, -17, 1);
        blade(0, 0, 5, -14, 2);
        blade(0, 0, -7, -8, 1);
        break;
      case 7:
        line(-10, 0, 5, -3, dark, 2);
        stem(3, -5, -2, 0);
        leaf(-2, -7);
        leaf(8, -6);
        curl(-6, 0, -1);
        break;
      case 8:
        for (const s of sides) blade(0, 0, s * 5, -11, 2, "#669e2c", sun);
        break;
      case 9:
        stem(0, -4);
        leaf(-2, -9, 4, 3);
        leaf(4, -9, 4, 3);
        blade(1, -3, 1, -9, 3, mid, sun);
        break;
      case 10:
        stem(0, -9);
        for (const s of sides) {
          leaf(1 + s * 4, -10, 3, 2);
          leaf(1 + s * 6, -5, 3, 2);
        }
        break;
      case 11:
        stem(0, -5);
        for (const s of sides) leaf(s * 6, -7, 6, 4);
        break;
      case 12:
        dot(-1, -7, white, 3, 8);
        for (const s of sides) leaf(s * 4, -8, 4, 4);
        break;
      case 13:
        for (const s of sides) sprig(0, -3, s);
        stem(0, -10);
        sprig(0, -8, 1);
        break;
      case 14:
        blade(0, 0, -10, -6, 2, "#207240");
        blade(0, 0, 7, -10, 3, "#287148");
        break;
      case 15:
        for (const k of [-6, 0, 6])
          blade(0, 0, k, k ? -11 : -15, 1, "#327733", lime, true);
        break;
    }
  } else
    switch (id) {
      case 0:
        for (const k of [-14, 14, -9, 9, 0])
          blade(0, -6, k, -22 + Math.abs(k) * 0.8, 3, "#598f28", lime, true);
        oval(0, -2, 7, 6, earth);
        oval(0, -2, 6, 5, "#f05473");
        oval(0, 0, 6, 3, "#ffadb0");
        oval(0, 1, 5, 2, "#fff6d2");
        dot(-4, -5, white, 3, 2);
        break;
      case 1:
      case 10:
        for (const s of sides) {
          stem(10 * s, -12);
          stem(4 * s, -17);
          if (id === 1) {
            for (let k = 0; k < 3; k++)
              blade(
                k * 4 * s,
                -10 + k * 3,
                (k + 1) * 6 * s,
                -15 + k * 5,
                4,
                "#467839",
                lime,
                true,
              );
            leaf(s * 5, -14, 5, 4);
            flower(s * 6, -17);
          } else {
            for (const k of [0, 1, 2]) {
              leaf(s * (4 * k + 4), -18 + 4 * k, 4, 3);
              leaf(s * (4 * k + 8), -15 + 4 * k, 3, 3);
            }
            flower(s * 7, -9, gold);
            flower(s * 14, -5, gold);
          }
        }
        if (id === 1) motif(g, 1, 7, -1);
        else leaf(0, -5);
        break;
      case 2:
        for (const s of sides) {
          stem(s * 9, -9);
          blade(0, -8, s * 9, -20, 4, mid, lime, true);
          blade(0, -7, s * 17, -12, 4);
          flower(s * 6, -13);
          motif(g, 2, s * 10, -4);
        }
        blade(0, -6, 0, -19, 3);
        motif(g, 2, 0, -2);
        break;
      case 3:
      case 4:
        for (const x of id === 3 ? [-6] : [-12, 11]) {
          dot(x, -22, "#673d26", 3, 24);
          dot(x + 1, -22, "#e9b762", 1, 23);
        }
        if (id === 4) {
          dot(-15, -20, earth, 31, 3);
          dot(-15, -20, "#eabc68", 31);
        }
        for (let j = 0; j < 3; j++) {
          const y = -6 - j * 6;
          line(-10, y, 11, y - 2, dark, 2);
          leaf(j % 2 ? 9 : -9, y, 4, 3);
          leaf(j % 2 ? -3 : 3, y - 2, 4, 3);
        }
        stem(-2, -18);
        curl(5, -16, 1);
        curl(-9, -13, -1);
        for (const [x, y] of [
          [-8, -10],
          [1, -14],
          [9, -11],
        ]) {
          oval(x, y + 5, 3, 6, dark);
          oval(x, y + 5, 2, 5, id === 3 ? "#84bb26" : "#30753e");
          if (id === 3)
            for (let j = 0; j < 3; j++) oval(x, y + 2 + j * 3, 1, 1, sun);
          else {
            dot(x - 1, y + 1, lime, 1, 7);
            dot(x + 1, y + 4, "#70af33", 1, 5);
          }
        }
        flower(-4, -18, id === 4 ? gold : white);
        break;
      case 5:
        stem(0, -20);
        for (const s of sides) {
          stem(s * 10, -12, 0, -6);
          blade(0, -14, s * 12, -20, 3, mid, lime, true);
          blade(s * 7, -8, s * 17, -13, 3, mid, lime, true);
          motif(g, 5, s * 10, -5);
        }
        motif(g, 5, 1, -11);
        motif(g, 5, 0, -2);
        break;
      case 6:
        for (const s of sides) {
          stem(s * 5, -20, s * 5, 0);
          sprig(s * 5, -17, s);
          line(s * 5, -19, s * 7, -23, gold, 2);
          for (const j of [0, 7]) {
            blade(s * 5, -j, s * 14, -j - 10, 2);
            blade(s * 5, -j, 0, -j - 8, 2);
          }
          motif(g, 6, s * 7, -10);
        }
        break;
      case 7:
      case 11:
        for (const s of sides) {
          blade(0, -2, s * 17, -8, 5);
          blade(0, -7, s * 9, -19, 4, mid, lime, true);
          curl(s * 12, -7, s);
        }
        flower(-10, -12, gold);
        melon(2, id === 11 ? -4 : -5, id === 11);
        break;
      case 8:
      case 12:
      case 14:
      case 15:
        for (const k of [0, -1, 1, -2, 2, -3, 3]) {
          const a = Math.abs(k),
            x = k * (id === 8 ? 5 : id === 12 ? 3 : id === 14 ? 6 : 4),
            y =
              id === 8
                ? -21 + 4 * a
                : id === 12
                  ? -17 + 2 * a
                  : id === 14
                    ? -16 + 4 * a
                    : -23 + 3 * a;
          if (id === 12) {
            leaf(x, y + 2, 4, 4);
            line(0, 0, x, y + 2, white, 2);
          } else if (id === 15) {
            blade(0, 0, x, y, 2, "#256236", lime, true);
            sprig(x * 0.7, y * 0.7, k < 0 ? -1 : 1);
          } else
            blade(
              0,
              0,
              x,
              y,
              id === 8 ? 4 : 3,
              id === 8 ? "#5f9c26" : "#236344",
              id === 8 ? sun : "#7fbe57",
            );
        }
        break;
      case 9:
      case 13:
        if (id === 9) {
          for (const s of sides) {
            leaf(9 * s, -10, 6, 4);
            leaf(4 * s, -15, 5, 4);
            blade(0, -2, 14 * s, -7, 4);
            curl(11 * s, -7, s);
          }
        } else
          for (const k of [-2, -1, 0, 1, 2]) {
            const y = -19 + Math.abs(k) * 3;
            stem(k * 5, y);
            for (let j = 0; j < 3; j++) sprig(k * 5, y + j * 3, k < 0 ? -1 : 1);
          }
        oval(2, -2, 7, 5, earth);
        oval(2, -2, 6, 4, id === 9 ? "#9f3354" : "#f57813");
        dot(-2, -4, id === 9 ? "#f58c8d" : "#ffcb64", 6, 2);
        dot(3, -1, earth, 4);
        break;
    }
  g.restore();
}
