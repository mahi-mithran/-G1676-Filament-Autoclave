// All canvas drawing, steam particles and screen shake. Reads state; contains no rules.
import { MAX_PRESSURE, MAX_SETTING } from './valves.js';
import { WARN_HEAT } from './anodes.js';

const TAU = Math.PI * 2;
const MAX_PARTS = 260;
const rnd = (a, b) => a + Math.random() * (b - a);

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.parts = []; this.shake = 0; this.t = 0;
    this.L = { ox: 0, oy: 0, cell: 60 };
    this.resize();
  }

  resize() {
    const d = Math.min(globalThis.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth || 800; this.h = this.canvas.clientHeight || 600; this.d = d;
    this.canvas.width = Math.round(this.w * d); this.canvas.height = Math.round(this.h * d);
  }
  reset() { this.parts.length = 0; this.shake = 0; }

  layout(def) {
    const pad = 26;
    const cell = Math.max(30, Math.min((this.w - pad * 2) / def.cols, (this.h - pad * 2) / def.rows, 150));
    this.L = { cell, ox: (this.w - cell * def.cols) / 2, oy: (this.h - cell * def.rows) / 2 };
    return this.L;
  }
  pos(gx, gy) { return [this.L.ox + gx * this.L.cell, this.L.oy + gy * this.L.cell]; }

  valveAt(s, px, py) {
    this.layout(s.def);
    let best = -1, bd = (this.L.cell * 0.32) ** 2;
    s.valves.forEach((v, i) => {
      const [x, y] = this.pos(v.x, v.y);
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  spark(x, y, color, n, speed = 120) {
    for (let i = 0; i < n && this.parts.length < MAX_PARTS; i++) {
      const a = rnd(0, TAU), v = rnd(speed * 0.3, speed);
      this.parts.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.4, 0.9), max: 0.9, r: rnd(1.5, 3), color });
    }
  }
  text(x, y, str, color) {
    this.parts.push({ k: 'text', x, y, vx: 0, vy: -38, life: 1.3, max: 1.3, str, color });
  }

  handle(e, s) {
    const [x, y] = this.pos(e.x, e.y), g = s.def.theme.glow;
    const n = this.reduced ? 0.4 : 1;
    if (e.type === 'refund') { this.text(x, y, `+${e.n} move`, '#9dffb0'); this.spark(x, y, '#9dffb0', Math.ceil(10 * n)); }
    else if (e.type === 'sterilized') { this.text(x, y, 'Sterilized', g); this.spark(x, y, g, Math.ceil(18 * n)); }
    else if (e.type === 'unseal') { this.text(x, y, 'Unsealed', '#fff'); this.spark(x, y, '#fff', Math.ceil(24 * n)); }
    else if (e.type === 'warn') this.text(x, y - 18, 'Anode hot', '#ff9a5c');
    else if (e.type === 'crack') {
      this.text(x, y, 'Glass cracked  -1', '#ff5050'); this.spark(x, y, '#ff6a4a', Math.ceil(36 * n), 220);
      if (!this.reduced) this.shake = 14;
    } else if (e.type === 'valve') this.spark(x, y, s.def.theme.pipe, Math.ceil(4 * n), 60);
    else if (e.type === 'lose' && !this.reduced) this.shake = 10;
  }

  update(dt, s) {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 30);
    if (s.scene === 'playing' && s.valves) {
      for (const v of s.valves) {
        if (v.setting > 0 && !this.reduced && Math.random() < v.setting * dt * 5 && this.parts.length < MAX_PARTS) {
          const [x, y] = this.pos(v.x, v.y);
          this.parts.push({ k: 'steam', x: x + rnd(-6, 6), y, vx: rnd(-10, 10), vy: rnd(-34, -16), life: rnd(0.9, 1.6), max: 1.6, r: rnd(5, 11) });
        }
      }
    }
    if (s.scene === 'win' && Math.random() < 0.7) {
      const cols = ['#fff3b0', '#ffb347', '#5fc8ff', '#c58bff', '#5dff8f'];
      this.spark(rnd(0, this.w), rnd(0, this.h * 0.5), cols[(Math.random() * cols.length) | 0], 3, 160);
    }
    for (const p of this.parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'spark') p.vy += 120 * dt; else if (p.k === 'steam') p.r += dt * 8;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  draw(s) {
    const { ctx, w, h, d } = this, def = s.def;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const th = def.theme;
    const bg = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h / 2, Math.max(w, h) * 0.75);
    bg.addColorStop(0, th.bg[1]); bg.addColorStop(1, th.bg[0]);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    const L = this.layout(def);
    ctx.save();
    if (this.shake > 0) ctx.translate(rnd(-1, 1) * this.shake, rnd(-1, 1) * this.shake);
    // riveted lab floor plate behind the board
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.strokeStyle = th.pipe; ctx.lineWidth = 2;
    this.round(L.ox - 10, L.oy - 10, L.cell * def.cols + 20, L.cell * def.rows + 20, 16); ctx.fill(); ctx.stroke();
    // pipes
    ctx.lineCap = 'round';
    for (const v of s.valves) {
      const [vx, vy] = this.pos(v.x, v.y);
      for (const f of v.feeds) {
        const t = s.trays[f]; const [tx, ty] = this.pos(t.c + 0.5, t.r + 0.5);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = L.cell * 0.09; ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = v.setting ? th.glow : th.pipe; ctx.globalAlpha = v.setting ? 0.55 + v.setting * 0.1 : 0.7;
        ctx.lineWidth = L.cell * 0.05; ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    s.trays.forEach((t) => this.tray(t, th, def));
    s.anodes.forEach((a) => this.anode(a, th, s));
    s.valves.forEach((v, i) => this.valve(v, th, i === s.cursor && s.scene !== 'menu', s));
    ctx.restore();
    this.drawParts();
  }

  round(x, y, w, h, r) {
    const c = this.ctx; c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  }

  tray(t, th, def) {
    const { ctx } = this, { cell } = this.L;
    const sz = cell * 0.8, [x, y] = this.pos(t.c + 0.1, t.r + 0.1);
    ctx.save();
    ctx.fillStyle = '#0a0806'; this.round(x, y, sz, sz, sz * 0.14); ctx.fill();
    ctx.globalAlpha = 0.12 + (t.pressure / MAX_PRESSURE) * 0.5; ctx.fillStyle = th.glow; this.round(x + 3, y + 3, sz - 6, sz - 6, sz * 0.12); ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = t.done ? 3.5 : 2.5; ctx.strokeStyle = t.done ? '#9dffb0' : th.pipe; this.round(x, y, sz, sz, sz * 0.14); ctx.stroke();
    // tungsten filament, brighter with sterilize progress
    const fx = x + sz * 0.14, fy = y + sz * 0.3, fw = sz * 0.52;
    ctx.strokeStyle = t.done ? '#fff' : th.glow; ctx.globalAlpha = t.done ? 1 : 0.25 + t.progress * 0.75;
    ctx.shadowColor = th.glow; ctx.shadowBlur = 4 + t.progress * 14; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, fy);
    for (let i = 1; i <= 8; i++) ctx.lineTo(fx + (fw * i) / 8, fy + (i % 2 ? -1 : 1) * sz * 0.07);
    ctx.stroke(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    // pressure number
    ctx.fillStyle = '#f4ead6'; ctx.font = `700 ${sz * 0.3}px ui-monospace, Menlo, Consolas, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(t.pressure), x + sz * 0.4, y + sz * 0.58);
    // gauge with band zone and exact tick
    const gx = x + sz * 0.78, gy = y + sz * 0.1, gw = sz * 0.12, gh = sz * 0.66;
    const yOf = (p) => gy + gh * (1 - p / (MAX_PRESSURE + 1));
    ctx.fillStyle = '#1b1612'; ctx.fillRect(gx, gy, gw, gh);
    ctx.fillStyle = 'rgba(93,255,143,0.75)'; ctx.fillRect(gx, yOf(t.max + 1), gw, yOf(t.min) - yOf(t.max + 1));
    ctx.fillStyle = '#fff'; ctx.fillRect(gx - 2, yOf(t.target + 0.5) - 1, gw + 4, 2);
    ctx.fillStyle = th.glow; ctx.beginPath();
    const ny = yOf(t.pressure + 0.5);
    ctx.moveTo(gx - 3, ny); ctx.lineTo(gx - 3 - sz * 0.07, ny - sz * 0.04); ctx.lineTo(gx - 3 - sz * 0.07, ny + sz * 0.04); ctx.fill();
    // sterilize bar
    ctx.fillStyle = '#1b1612'; ctx.fillRect(x + sz * 0.1, y + sz * 0.86, sz * 0.8, sz * 0.06);
    ctx.fillStyle = t.done ? '#9dffb0' : th.glow; ctx.fillRect(x + sz * 0.1, y + sz * 0.86, sz * 0.8 * t.progress, sz * 0.06);
    if (t.sealed) { // sealed tray: locked plate
      ctx.fillStyle = 'rgba(8,6,4,0.78)'; this.round(x, y, sz, sz, sz * 0.14); ctx.fill();
      ctx.strokeStyle = th.glow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz * 0.42, sz * 0.12, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = th.glow; ctx.fillRect(x + sz * 0.36, y + sz * 0.42, sz * 0.28, sz * 0.2);
    }
    ctx.restore();
  }

  valve(v, th, selected, s) {
    const { ctx } = this, r = this.L.cell * 0.17, [x, y] = this.pos(v.x, v.y);
    ctx.save();
    if (selected) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(x, y, r + 7 + Math.sin(this.t * 6) * 1.5, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    const coolFor = s.anodes.some((a) => s.valves[a.cool] === v);
    ctx.fillStyle = '#2a1d0e'; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = coolFor ? '#7fe3ff' : th.pipe; ctx.lineWidth = coolFor ? 3.5 : 2.5; ctx.stroke();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
    g.addColorStop(0, '#f3d28a'); g.addColorStop(1, '#8a5a1e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    for (let i = 0; i <= MAX_SETTING; i++) { // one notch per setting, lit up to the current one
      const a = -Math.PI / 2 + (i / (MAX_SETTING + 1)) * TAU;
      ctx.fillStyle = i <= v.setting && v.setting > 0 ? th.glow : '#3b2a14';
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8), 2.4, 0, TAU); ctx.fill();
    }
    const a = -Math.PI / 2 + (v.setting / (MAX_SETTING + 1)) * TAU;
    ctx.strokeStyle = '#1a1209'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85); ctx.stroke();
    ctx.restore();
  }

  anode(a, th, s) {
    const { ctx } = this, { cell } = this.L, [x, y] = this.pos(a.x, a.y);
    const hot = a.heat, warn = hot >= WARN_HEAT, pulse = warn ? 0.5 + 0.5 * Math.sin(this.t * 14) : 0;
    ctx.save();
    ctx.shadowColor = warn ? '#ff4a2a' : th.glow; ctx.shadowBlur = 6 + hot * 22;
    ctx.fillStyle = `rgba(${Math.round(120 + hot * 135)},${Math.round(190 - hot * 120)},${Math.round(230 - hot * 190)},${0.25 + hot * 0.55})`;
    ctx.strokeStyle = warn ? `rgba(255,${Math.round(90 + pulse * 120)},60,1)` : 'rgba(220,240,255,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, cell * 0.11, cell * 0.17, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = warn ? '#fff' : th.glow; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y - cell * 0.1); ctx.lineTo(x, y + cell * 0.1); ctx.stroke();
    ctx.fillStyle = '#1b1612'; ctx.fillRect(x - cell * 0.14, y + cell * 0.2, cell * 0.28, 4);
    ctx.fillStyle = warn ? '#ff5a3a' : th.glow; ctx.fillRect(x - cell * 0.14, y + cell * 0.2, cell * 0.28 * hot, 4);
    if (warn) { ctx.strokeStyle = `rgba(255,80,50,${0.4 + pulse * 0.6})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, cell * 0.24, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }

  drawParts() {
    const { ctx } = this;
    for (const p of this.parts) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      ctx.globalAlpha = p.k === 'steam' ? a * 0.28 : a;
      if (p.k === 'text') {
        ctx.fillStyle = p.color; ctx.font = '700 15px ui-monospace, Menlo, Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillText(p.str, p.x, p.y);
      } else {
        ctx.fillStyle = p.k === 'steam' ? '#e8f2ff' : p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
