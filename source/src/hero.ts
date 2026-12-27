// Coordinates relative to the contact point between boots and ground.
export function paintHero(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  face: number,
  step: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(face, 1);
  c.lineJoin = "round";
  c.lineCap = "round";
  const ink = "#482d29";
  function fill(p: Path2D, color: string, w = 2) {
    c.fillStyle = color;
    c.fill(p);
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = ink;
      c.stroke(p);
    }
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    line = 0,
  ) {
    let p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    fill(p, color, line);
  }
  function shape(path: string, color: string, w = 2) {
    fill(new Path2D(path), color, w);
  }
  oval(0, -2, 21, 4, "#352b2866");
  for (const i of [-1, 1]) {
    c.save();
    c.translate(i * 8, -Math.max(0, i * step));
    shape("M-6 -19H6V-3H-6Z", "#354766");
    shape("M-6 -9H6Q12 -8 9 -2H-6Z", "#994b29");
    oval(1, -7, 4, 1, "#ed9956");
    c.restore();
  }
  c.translate(0, -Math.abs(step) / 2);
  oval(-14, -27, 8, 12, "#ae5429", 2);
  for (const i of [-1, 1]) {
    c.save();
    c.translate(i * 15, -24 + i * step * 0.5);
    oval(i * 2, 5, 4, 5, "#ffca91", 1.7);
    oval(0, -2, 5, 8, "#fff2cb", 2);
    c.restore();
  }
  shape("M-10 -37Q0 -41 10 -37L14 -14Q0 -10 -14 -14Z", "#558bb0");
  shape("M-12 -21Q-4 -14 13 -20L13 -14Q0 -10 -13 -14Z", "#315579", 0);
  shape("M-10 -35L10 -19L8 -16L-13 -31Z", "#ce6d37", 1);
  shape("M4 -24L16 -22L15 -14Q9 -10 3 -16Z", "#ae4427", 1.6);
  oval(10, -20, 2, 1.5, "#ffd66a");
  oval(-1, -49, 23, 19, "#4c302a", 2);
  oval(2, -46, 19, 14, "#ffce97", 1.8);
  shape(
    "M-20 -56Q-23 -43 -15 -39L-12 -49Q-5 -50 -1 -56L-2 -51Q7 -51 11 -57L21 -46L21 -59Z",
    "#482b2a",
    1,
  );
  for (const i of [-1, 1]) {
    oval(3 + 12 * i, -41, 3.6, 1.8, "#f58869");
    oval(3 + 8 * i, -45, 2.3, 3.5, ink);
    oval(3 + 8 * i, -46.5, 0.85, 1, "white");
  }
  shape("M1 -40Q3 -37 6 -40", "#ed936d", 1.2);
  shape("M-24 -61Q-20 -81 -3 -80Q18 -81 23 -61Z", "#f2b445");
  shape("M-17 -68Q-12 -80 4 -77Q-7 -75 -9 -69Z", "#ffe58e", 0);
  shape("M-22 -67Q-2 -70 21 -67L23 -61H-24Z", "#c9492c", 1.6);
  oval(0, -59, 33, 6, "#b36a2c", 2);
  shape("M-33 -60Q-5 -69 32 -60Q15 -54 -33 -60Z", "#ffdb76", 1.5);
  for (let i = -6; i <= 6; i++)
    oval(i * 4, -60.5 + Math.abs(i) * 0.2, 1, 0.65, "#ce8034");
  shape(
    "M-15 -65Q-32 -64 -28 -75Q-18 -75 -15 -65M-15 -65Q-17 -77 -9 -79Q-6 -70 -15 -65",
    "#85ac48",
    1.6,
  );
  oval(-15, -65, 3, 3, "#ffcf53", 1);
  c.restore();
}
