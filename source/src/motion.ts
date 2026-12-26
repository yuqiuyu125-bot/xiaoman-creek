const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let elapsed = 0,
  stop = () => {};
export function sceneMotion(
  canvas?: HTMLCanvasElement,
  paint?: (ms: number) => void,
  paused = false,
) {
  stop();
  stop = () => {};
  if (!canvas || !paint) return;
  paint(elapsed);
  if (paused) return;
  let id = 0,
    last = 0,
    visible = false,
    away = false;
  function tick(now: number) {
    if (!last) last = now;
    if (now - last >= 1000 / 15) {
      elapsed += Math.min(120, now - last);
      last = now;
      paint!(elapsed);
    }
    id = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(id);
    last = 0;
    if (visible && !away && !document.hidden && !reduced.matches)
      id = requestAnimationFrame(tick);
  }
  const hide = () => {
      away = true;
      sync();
    },
    show = () => {
      away = false;
      sync();
    };
  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
  stop = () => {
    away = true;
    sync();
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync);
    window.removeEventListener("pagehide", hide);
    window.removeEventListener("pageshow", show);
  };
}
