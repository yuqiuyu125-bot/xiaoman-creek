export const tracks = [
  "title",
  "spring",
  "summer",
  "autumn",
  "winter",
  "rain",
  "fair",
  "lantern",
];
export const titles = [
  "推开木门",
  "桃枝探过墙",
  "荷叶上的午后",
  "晒谷的院子",
  "窗里有灯",
  "雨落青瓦",
  "桥头赶集",
  "给你留一盏灯",
];
export const settings = { mute: true, vol: [45, 30, 60] };
export const AudioEngine =
  window.AudioContext || (window as any).webkitAudioContext;
let ctx: AudioContext,
  buses: GainNode[] = [],
  master: GainNode;
const serial = [0, 0];
const current: AudioBufferSourceNode[] = [],
  gains: GainNode[] = [],
  wanted = ["", ""],
  short = new Map<string, AudioBuffer>();
export function mix() {
  if (!ctx) return;
  master.gain.value = settings.mute ? 0 : 1;
  buses.forEach((b, i) => (b.gain.value = settings.vol[i] / 100));
}
export function enable() {
  if (settings.mute) {
    mix();
    return;
  }
  try {
    if (!ctx) {
      ctx = new AudioEngine();
      master = ctx.createGain();
      master.connect(ctx.destination);
      buses = settings.vol.map(() => {
        let node = ctx.createGain();
        node.connect(master);
        return node;
      });
      ctx.onstatechange = () => {
        if (!document.hidden && String(ctx.state) === "interrupted") resume();
      };
    }
    mix();
    ctx.resume().catch(() => {});
  } catch {}
}
async function load(id: string) {
  const r = await fetch("./audio/" + id + ".mp3");
  if (!r.ok) throw Error();
  return ctx.decodeAudioData(await r.arrayBuffer());
}
export async function loop(id: string, k: number) {
  if (!ctx || settings.mute || wanted[k] === id) return;
  wanted[k] = id;
  const version = ++serial[k];
  try {
    const buf = id ? await load(id) : null;
    if (serial[k] !== version) return;
    const t = ctx.currentTime;
    if (current[k]) {
      let p = gains[k].gain;
      p.cancelScheduledValues(t);
      p.setValueAtTime(p.value, t);
      p.linearRampToValueAtTime(0, t + 1.5);
      current[k].stop(t + 1.55);
      delete current[k];
    }
    if (buf) {
      const src = ctx.createBufferSource(),
        g = ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      src.connect(g);
      g.connect(buses[k]);
      g.gain.value = 0;
      g.gain.linearRampToValueAtTime(
        (
          {
            lantern: 0.55,
            cicada: 0.5,
            leaves: 1.35,
            tiles: 1.23,
            fire: 1.35,
          } as Record<string, number>
        )[id] ?? 1,
        t + 1.5,
      );
      src.start();
      current[k] = src;
      gains[k] = g;
    }
  } catch {
    if (serial[k] === version) wanted[k] = "";
  }
}
let last = 0;
export async function fx(id = "tap", bus = 2) {
  if (
    !ctx ||
    settings.mute ||
    document.hidden ||
    (bus === 2 && performance.now() - last < 90)
  )
    return;
  if (bus === 2) last = performance.now();
  try {
    const b = short.get(id) || (await load(id));
    short.set(id, b);
    if (document.hidden || ctx.state !== "running" || settings.mute) return;
    const a = ctx.createBufferSource();
    a.buffer = b;
    a.connect(buses[bus]);
    a.start();
  } catch {}
}
function resume() {
  if (ctx && !settings.mute) ctx.resume().catch(() => {});
}
document.addEventListener("visibilitychange", () =>
  document.hidden ? ctx?.suspend() : resume(),
);
window.addEventListener("pagehide", () => ctx?.suspend());
window.addEventListener("pageshow", resume);
document.addEventListener("click", () => {
  if (ctx?.state !== "running") resume();
});
