/* A globe written in code: every row of the sphere is a running line of source, typed and retyped as it turns. */
const SRC = "const agent = await devsphere.match({ skills: ['Next.js', 'Flutter'] }); if (agent.ready) { return agent.start(project); } export function build(idea) { const plan = scope(idea); return ship(plan); } class App extends Widget { Widget build(context) => Home(); } SELECT name, skill FROM agents WHERE ready = 1; for (const test of suite) { await run(test); } import { quote } from 'devsphere'; let price = quote(hours * rate); <Project team={agents} live /> npm run deploy && git push origin main; ";
const INKS = ['#7F8B90', '#FFFFFF', '#5FCB9A', '#27DCFF'];
const KEY = /^(const|await|if|return|export|function|class|extends|for|of|import|from|let|SELECT|FROM|WHERE|npm|git)$/;
/* colour each character the way an editor would */
const TONE = (() => { const out = new Array(SRC.length).fill(0), re = /'[^']*'|[A-Za-z]+|\d+/g; let m; while ((m = re.exec(SRC))) { const w = m[0], c = w[0] === "'" ? 1 : KEY.test(w) ? 2 : SRC[m.index + w.length] === '(' ? 3 : 1; out.fill(c, m.index, m.index + w.length); } return out; })();
const ROWS = 25, ADV = 0.07, SIZE = 0.118, CELL = 44, RING = 104;
const mono = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
class CodeGlobe {
  constructor(canvas, globe) { this.canvas = canvas; this.globe = globe; }
  start() {
    const c = this.canvas; if (!c) return;
    this.ctx = c.getContext('2d'); this.visible = true; this.t = 0; this.yaw = 0; this.push = 0; this.mx = this.my = this.lx = this.ly = 0;
    this.make(); this.atlas();
    if (document.fonts && document.fonts.load) document.fonts.load('600 32px "JetBrains Mono"').then(() => { if (this.ctx) { this.atlas(); if (this.quiet.matches) this.still(); } }, () => {});
    this.quiet = matchMedia('(prefers-reduced-motion: reduce)');
    this.onQuiet = () => { cancelAnimationFrame(this.raf); this.raf = 0; this.go(); };
    this.quiet.addEventListener('change', this.onQuiet);
    this.onMove = (e) => {
      this.mx = e.clientX / innerWidth - 0.5; this.my = e.clientY / innerHeight - 0.5;
      if (this.drag !== undefined) { this.push = (e.clientX - this.drag) * 0.006; this.yaw += this.push; this.drag = e.clientX; }
    };
    this.onUp = () => { this.drag = undefined; };
    this.onDown = (e) => { this.drag = e.clientX; };
    this.onSize = () => { if (this.quiet.matches) this.still(); };
    window.addEventListener('pointermove', this.onMove, { passive: true }); window.addEventListener('pointerup', this.onUp); window.addEventListener('pointercancel', this.onUp); window.addEventListener('resize', this.onSize);
    if (this.globe) this.globe.addEventListener('pointerdown', this.onDown);
    if ('IntersectionObserver' in window) { this.io = new IntersectionObserver((s) => { this.visible = s[s.length - 1].isIntersecting; this.go(); }); this.io.observe(c); }
    this.go();
  }
  make() {
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    this.rows = [];
    for (let k = 0; k < ROWS; k++) {
      const lat = ((k + 0.5) / ROWS - 0.5) * Math.PI * 0.94, cos = Math.cos(lat), n = Math.max(6, Math.floor(6.2832 * cos / ADV)), g = [];
      for (let i = 0; i < n; i++) g.push([(rnd() - 0.5) * 4.6, 1.6 + rnd() * 2.6, (rnd() - 0.5) * 2, rnd() * 0.9]);
      this.rows.push({ y: Math.sin(lat), cos, n, g, at: Math.floor(rnd() * SRC.length), speed: 9 + rnd() * 12, off: rnd() * n, drift: (k % 2 ? 1 : -1) * (0.015 + rnd() * 0.03) });
    }
    this.rain = []; for (let i = 0; i < 46; i++) this.rain.push([rnd(), 0.35 + rnd() * 0.65, rnd() * 40, 8 + Math.floor(rnd() * 12), rnd() * 99 | 0]);
  }
  atlas() {
    const chars = [...new Set(SRC + '01')].filter((c) => c !== ' '), a = document.createElement('canvas'); a.width = CELL * chars.length; a.height = CELL * INKS.length;
    const x = a.getContext('2d'); x.font = '600 34px ' + mono; x.textAlign = 'center'; x.textBaseline = 'middle'; this.col = {};
    INKS.forEach((ink, r) => { x.fillStyle = ink; chars.forEach((c, i) => { this.col[c] = i * CELL; x.fillText(c, i * CELL + CELL / 2, r * CELL + CELL / 2 + 1); }); });
    this.sheet = a;
  }
  still() { this.t = 9; this.draw(); }
  go() {
    if (this.raf || !this.ctx || !this.visible) return;
    if (this.quiet.matches) { this.still(); return; }
    let last = performance.now();
    const step = (now) => {
      this.raf = 0; if (!this.ctx || !this.visible || this.quiet.matches) return;
      this.raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; this.t += dt;
      if (this.drag === undefined) { this.push *= Math.pow(0.04, dt); this.yaw += dt * 0.2 + this.push; }
      this.lx += (this.mx - this.lx) * 0.05; this.ly += (this.my - this.ly) * 0.05;
      this.draw();
    };
    this.raf = requestAnimationFrame(step);
  }
  draw() {
    const c = this.canvas, x = this.ctx, W = c.clientWidth, H = c.clientHeight; if (!W || !H || !this.globe) return;
    const D = Math.min(2, devicePixelRatio || 1), w = Math.round(W * D), h = Math.round(H * D); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const b = c.getBoundingClientRect(), q = this.globe.getBoundingClientRect(), z0 = W / (b.width || W), gx = (q.left - b.left + q.width / 2) * z0, gy = (q.top - b.top + q.height / 2) * z0, R = q.width * z0 * 0.365, t = this.t, col = this.col, sheet = this.sheet;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h);
    /* code falling in the distance */
    for (const [px, dep, off, len, id] of this.rain) {
      const s = 15 * dep, head = (t * 5.5 * dep + off) % (H / s + len), X = px * W; x.setTransform(D, 0, 0, D, 0, 0);
      for (let j = 0; j < len; j++) { const r = Math.floor(head) - j; if (r < 0) continue; const y = r * s; if (y > H) continue; const ch = (r * 31 + id * 17 + Math.floor(t * 1.5 + r)) % 3 ? '0' : '1'; x.globalAlpha = 0.22 * dep * (1 - j / len) * (X < gx - R * 1.3 ? 0.4 : 1); x.drawImage(sheet, col[ch], CELL * 2, CELL, CELL, X, y, s * 1.3, s * 1.3); }
    }
    const tx = 0.32 + this.ly * 0.4, ty = this.yaw + this.lx * 0.7, ct = Math.cos(tx), st = Math.sin(tx), cz = Math.cos(-0.16), sz = Math.sin(-0.16);
    const put = (ch, ink, px, py, pz, ex, ey, ez, nx, ny, nz, size, alpha) => {
      const turn = (a, y, zz) => { const y1 = y * ct - zz * st, z1 = y * st + zz * ct; return [a * cz - y1 * sz, a * sz + y1 * cz, z1]; };
      const P = turn(px, py, pz), E = turn(ex, ey, ez), N = turn(nx, ny, nz), p = 4 / (4 - P[2]), s = R * p * size / CELL * D;
      x.globalAlpha = alpha; x.setTransform(E[0] * s, -E[1] * s, -N[0] * s, N[1] * s, (gx + P[0] * R * p) * D, (gy - P[1] * R * p) * D);
      x.drawImage(sheet, col[ch], ink * CELL, CELL, CELL, -CELL / 2, -CELL / 2, CELL, CELL);
    };
    for (let side = 0; side < 2; side++) {
      if (side) { x.setTransform(D, 0, 0, D, 0, 0); x.globalAlpha = Math.min(1, t / 2) * 0.62; const g = x.createRadialGradient(gx - R * 0.3, gy - R * 0.35, R * 0.1, gx, gy, R * 1.02); g.addColorStop(0, '#24483A'); g.addColorStop(0.75, '#1D2B28'); g.addColorStop(1, '#1D2629'); x.fillStyle = g; x.beginPath(); x.arc(gx, gy, R * 1.005, 0, 6.2832); x.fill(); }
      for (let k = 0; k < ROWS; k++) {
        const o = this.rows[k], spin = ty + t * o.drift, run = t * o.speed + o.off;
        for (let i = 0; i < o.n; i++) {
          const th = i / o.n * 6.2832 + spin, sx = Math.sin(th), cx = Math.cos(th), X = sx * o.cos, Z = cx * o.cos, front = o.y * st + Z * ct > -0.02;
          const g = o.g[i], u = Math.min(1, Math.max(0, (t - g[3] - 0.15) / 1.7)), e = u * u * (3 - 2 * u);
          if (front !== !!side && e > 0.98) continue; if (e <= 0.98 && !side) continue;
          const lap = Math.floor((run - i) / o.n), d = run - i - lap * o.n; if (d > o.n - 5 && e > 0.98) continue;
          const at = (((o.at + i + lap * 37) % SRC.length) + SRC.length) % SRC.length, ch = SRC[at]; if (ch === ' ') continue;
          const hot = Math.exp(-d / 7), face = Math.max(0, o.y * st + Z * ct);
          let al = front ? 0.3 + 0.62 * face + hot * 0.5 : 0.13 + hot * 0.12; al = al * e + (1 - e) * 0.55 * Math.min(1, u * 8 + 0.15);
          const f = 1 - e; put(ch, d < 2 ? 1 : TONE[at], X * e + g[0] * f, o.y * e + (g[1] - u * 2.4) * f, Z * e + g[2] * f, cx * e + f, 0, -sx * e, -sx * o.y * e, o.cos * e + f, -cx * o.y * e, SIZE * (1 + hot * 0.25), Math.min(1, al));
        }
      }
      /* a ring of binary in orbit */
      const show = Math.min(1, Math.max(0, (t - 1.6) / 1.2));
      if (show) for (let i = 0; i < RING; i++) { const th = i / RING * 6.2832 - t * 0.28 - this.lx, s = Math.sin(th), k = Math.cos(th), r = 1.3, y = s * 0.42; if ((k * ct + y * st > 0) !== !!side) continue; const beat = Math.exp(-(((i - t * 16) % RING + RING) % RING) / 9); put((i * 7 + Math.floor(t * 0.7 + i * 0.37)) % 3 ? '0' : '1', beat > 0.5 ? 1 : 2, s * r, y, k * r, k, k * 0.32, -s, 0, 1, 0, 0.085, show * (side ? 0.62 + beat * 0.4 : 0.2)); }
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  }
}
new CodeGlobe(document.getElementById('globe-canvas'), document.getElementById('globe')).start();
