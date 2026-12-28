// The orbital markers represent current connections. The particle field
// and moving lights are decoration, never an inference or traffic meter.
export function constellation(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const background = document.createElement("canvas");
  const tau = Math.PI * 2;
  const cos = Math.cos, sin = Math.sin;
  let w = 0, h = 0, cx = 0, cy = 0, radius = 0, scale = 1;
  let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = 0, tick = 0, frame = 0;
  let markers: { x: number; y: number; tint: string; active: boolean; selected: boolean }[] = [];
  let pan = 0, tilt = 0;
  const dots: number[][] = [];
  for (let j = 0; j < 110; j++) {
    const lat = (j / 110 - .5) * Math.PI;
    const n = Math.ceil(236 * cos(lat));
    for (let i = 0; i < n; i++) {
      const a = tau * (i + j / 110) / n;
      const wave = .11 * sin(a * 3 + 4 * lat) + .04 * cos(a * 6 - 3 * lat);
      const r = 1 + wave * cos(lat);
      const angle = lat + .22 * sin(a * 2 + lat * 3) * cos(lat);
      dots.push([r * cos(angle) * cos(a), r * sin(angle), r * cos(angle) * sin(a), wave, sin(a + lat * 6)]);
    }
  }
  function backdrop() {
    const bg = background.getContext("2d")!;
    bg.setTransform(scale, 0, 0, scale, 0, 0);
    let seed = 131;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function glow(x: number, y: number, size: number, color: string) {
      const gradient = bg.createRadialGradient(x, y, 0, x, y, size);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "transparent");
      bg.fillStyle = gradient;
      bg.fillRect(x - size, y - size, size * 2, size * 2);
    }
    bg.fillStyle = "#080e1a";
    bg.fillRect(0, 0, w, h);
    glow(cx, cy, radius * 3.6, "#123353");
    glow(cx - radius * .7, cy - radius * .35, radius * 2.1, "#08687288");
    glow(cx + radius * .75, cy + radius * .5, radius * 1.9, "#4536ab80");
    for (let x = (cx % 32); x < w; x += 32) for (let y = cy % 32; y < h; y += 32) {
      bg.fillStyle = "#97bcfa24";
      bg.fillRect(x, y, 1.15, 1.15);
    }
    for (let i = 0; i < w * h / 285; i++) {
      const x = random() * w, y = random() * h;
      const r = .2 + random() ** 5 * 1.35;
      bg.fillStyle = "rgba(176,223,255," + (.12 + random() * .65) + ")";
      bg.fillRect(x, y, r, r);
      if (r > 1.49) {
        glow(x, y, 7, "#6592fe59");
        bg.fillRect(x - 2, y, 5, .5);
        bg.fillRect(x, y - 2, .5, 5);
      }
    }
    bg.translate(cx, cy);
    for (const factor of [1.28, 1.35, 1.84, 2.44]) {
      const r = factor * radius;
      bg.setLineDash(factor === 1.35 ? [1, 5] : []);
      bg.strokeStyle = factor > 1.4 ? "#91b0ee18" : "#95bffa35";
      bg.lineWidth = .8;
      bg.beginPath(); bg.arc(0, 0, r, 0, tau); bg.stroke();
    }
    bg.setLineDash([]);
    for (let i = 0; i < 120; i++) {
      bg.rotate(tau / 120);
      bg.fillStyle = i % 5 ? "#87cfff47" : "#9ee6ff8c";
      bg.fillRect(radius * 1.28, 0, i % 5 ? 2 : 5, .8);
    }
    for (let i = 0; i < 2700; i++) {
      const a = random() * tau, r = radius * (1 + random() ** 2 * 1.7);
      bg.fillStyle = "rgba(144,220,255," + random() * .62 + ")";
      bg.fillRect(cos(a) * r, sin(a) * r, random() * 1.7, 1);
    }
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(background, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, cx * scale, cy * scale);
    ctx.globalCompositeOperation = "lighter";
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate([-.36, .27, -.43][k]!);
      const a = radius * (2.25 + k * .15), b = radius * (.69 + k * .08);
      ctx.strokeStyle = ["#51e6f675", "#938bff66", "#6ca5ce38"][k]!;
      ctx.lineWidth = .9;
      ctx.beginPath(); ctx.ellipse(0, 0, a, b, 0, 0, tau); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const angle = tick * (.2 + k * .05) + k + i * 2.13;
        ctx.fillStyle = k === 1 ? "#b0a0ff" : "#74dada";
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(cos(angle) * a, sin(angle) * b, i === 1 ? 2.5 : 1.4, 0, tau); ctx.fill();
      }
      ctx.restore();
    }
    for (const m of markers) {
      const x = (m.x - .5) * w, y = (m.y - .5) * h;
      ctx.strokeStyle = m.tint + (m.selected ? "e0" : m.active ? "9c" : "45");
      ctx.lineWidth = m.selected ? 2 : 1; ctx.setLineDash(m.selected ? [] : [3, 6]);
      ctx.lineDashOffset = -tick * 6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(.5 * x, .9 * y, 0, 0); ctx.stroke();
    }
    ctx.setLineDash([]);
    const rot = tick * .097 + pan, c = cos(rot), s = sin(rot);
    const v = .38 + .13 * sin(tick * .24) + tilt, cv = cos(v), sv = sin(v);
    const pulse = .064 * sin(tick * .64);
    ctx.globalCompositeOperation = "source-over";
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.32);
    glow.addColorStop(0, "#061834"); glow.addColorStop(.52, "#082044fa");
    glow.addColorStop(.76, "#3c91aa59"); glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(-radius * 1.4, -radius * 1.4, radius * 2.8, radius * 2.8);
    ctx.globalCompositeOperation = "lighter";
    const size = Math.min(1.6, Math.max(.8, radius / 91));
    for (const dot of dots) {
      const x = dot[0]! * c - dot[2]! * s, depth = dot[2]! * c + dot[0]! * s;
      const y = dot[1]! * cv - depth * sv, z = depth * cv + dot[1]! * sv;
      const distance = radius * (1 + pulse * dot[4]!);
      const u = (.88 * x + .44 * y), a = (.88 * y - .44 * x);
      const lum = (z < 0 ? .2 : .54) + .23 * dot[4]! + .11;
      ctx.fillStyle = u + a * .54 < -.35 ? "#57f6ce" : u + a * .68 < .05 ? "#36dafa" : u + a * .52 < .67 ? "#488fff" : "#9973ff";
      ctx.globalAlpha = Math.max(.045, lum);
      const width = size * (.7 + (z > 0 ? .42 : 0) + dot[3]! * 2);
      ctx.fillRect(u * distance, a * distance, width, width);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  function animate(now: number) {
    frame = 0;
    if (!running || document.hidden) return;
    if (now - last > 42) {
      tick += Math.min(.08, (now - last) / 1000);
      last = now;
      render();
    }
    frame = requestAnimationFrame(animate);
  }
  function redraw() {
    render();
    if (running && !frame && !document.hidden) frame = requestAnimationFrame(animate);
  }
  new ResizeObserver(() => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    scale = Math.min(devicePixelRatio, 2);
    cx = w / 2; cy = h / 2;
    radius = Math.min(w * .146, h * .218);
    canvas.width = background.width = Math.round(w * scale);
    canvas.height = background.height = Math.round(h * scale);
    backdrop();
    redraw();
  }).observe(canvas);
  canvas.onpointermove = e => {
    if (!running || !w) return;
    pan = (e.offsetX / w - .5) * .6;
    tilt = (e.offsetY / h - .5) * .5;
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) redraw(); });
  return {
    get running() { return running; },
    setRunning(value: boolean) { running = value; redraw(); },
    update(next: typeof markers) { markers = next; redraw(); },
  };
}
