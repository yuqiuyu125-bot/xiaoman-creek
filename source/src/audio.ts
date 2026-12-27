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
let pending: AbortController | undefined;
const recent = new Map<string, AudioBuffer>();
async function music(id: string, early: (b: AudioBuffer) => void) {
  const hit = recent.get(id);
  if (hit) return hit;
  pending = new AbortController();
  const response = await fetch("./audio/" + id + ".mp3", {
    signal: pending.signal,
    priority: "high",
  });
  if (!response.ok) throw Error();
  // Decode the opening separately when supported, without blocking the complete track.
  const reader = response.clone().body?.getReader();
  if (reader)
    void (async () => {
      try {
        const head = new Uint8Array(49152);
        let n = 0;
        while (n < head.length) {
          const { value, done } = await reader.read();
          if (done) return;
          head.set(value.subarray(0, head.length - n), n);
          n += value.length;
        }
        const b = await ctx.decodeAudioData(head.buffer);
        if (b.duration >= 2) early(b);
      } catch {
      } finally {
        reader.cancel().catch(() => {});
      }
    })();
  const b = await ctx.decodeAudioData(await response.arrayBuffer());
  if (recent.size >= 2) recent.delete(recent.keys().next().value!);
  recent.set(id, b);
  return b;
}
export async function loop(id: string, k: number) {
  if (!ctx || settings.mute || wanted[k] === id) return;
  wanted[k] = id;
  const version = ++serial[k];
  let finished = false,
    preview: AudioBuffer | undefined,
    start = 0;
  function play(buf: AudioBuffer | null) {
    const fade = preview ? 0.08 : current[k] ? 0.65 : 0.16;
    const t = ctx.currentTime;
    if (current[k]) {
      let p = gains[k].gain;
      p.cancelScheduledValues(t);
      p.setValueAtTime(p.value, t);
      p.linearRampToValueAtTime(0, t + fade);
      current[k].stop(t + fade + 0.05);
      delete current[k];
    }
    if (buf) {
      const src = ctx.createBufferSource(),
        g = ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      src.connect(g);
      g.connect(buses[k]);
      g.gain.setValueAtTime(0, t);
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
        t + fade,
      );
      src.start(
        t,
        preview ? ((t - start) % preview.duration) % buf.duration : 0,
      );
      current[k] = src;
      gains[k] = g;
    }
  }
  try {
    if (k === 0) pending?.abort();
    const buf = !id
      ? null
      : k === 0
        ? await music(id, (b) => {
            if (finished || serial[k] !== version) return;
            start = ctx.currentTime;
            play(b);
            preview = b;
          })
        : await load(id);
    finished = true;
    if (serial[k] === version) play(buf);
  } catch {
    finished = true;
    if (serial[k] === version) {
      wanted[k] = "";
      if (preview) play(null);
    }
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
