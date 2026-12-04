// Owns the state, the scene machine, the single rAF loop, score, health and restart.
import { LEVELS } from './levels.js';
import { createValves, cycleValve, propagate, moveCursor } from './valves.js';
import { createTrays, updateTrays, checkExact, allSterilized, anyProgressing } from './trays.js';
import { createAnodes, updateAnodes } from './anodes.js';

export const MAX_DT = 0.05;
export const MAX_HEALTH = 3;
export const AUTO_ADVANCE = 4.5;
export const EXACT_SCORE = 50;
export const MOVE_BONUS = 20;
export const HEALTH_BONUS = 100;

export class Game {
  constructor({ renderer = null, ui = null, raf = globalThis.requestAnimationFrame && globalThis.requestAnimationFrame.bind(globalThis), levels = LEVELS } = {}) {
    this.levels = levels;
    this.renderer = renderer;
    this.ui = ui;
    this.last = 0;
    this.shownScene = null;
    this.state = { levels: levels.length, scene: 'menu', levelIdx: 0, score: 0, health: MAX_HEALTH, events: [], over: null };
    this.loadLevel(0);
    this.state.scene = 'menu';
    this.raf = raf;
    this.frame = (now) => {
      const dt = this.last ? Math.min((now - this.last) / 1000, MAX_DT) : 0;
      this.last = now;
      this.update(dt);
      if (this.renderer) this.renderer.draw(this.state);
      this.raf(this.frame);
    };
    if (this.raf) this.raf(this.frame); // the only place the loop is started
    this.sync();
  }

  loadLevel(i) {
    const s = this.state, def = this.levels[i];
    Object.assign(s, {
      levelIdx: i, def, valves: createValves(def), trays: createTrays(def), anodes: createAnodes(def),
      moves: def.budget, cursor: 0, events: [], time: 0, advance: 0, over: null, exactCount: 0,
      scene: 'playing', levelStartScore: s.score, levelStartHealth: s.health, summary: null,
    });
    propagate(s);
    if (this.renderer) this.renderer.reset();
  }

  start(levelIdx = 0) {
    Object.assign(this.state, { score: 0, health: MAX_HEALTH });
    this.loadLevel(levelIdx);
    this.sync();
  }
  restart() { this.start(0); }
  resetLevel() {
    const s = this.state;
    if (s.scene === 'menu' || s.scene === 'win') return;
    s.score = s.levelStartScore; s.health = s.levelStartHealth;
    this.loadLevel(s.levelIdx);
    this.sync();
  }
  toMenu() {
    Object.assign(this.state, { score: 0, health: MAX_HEALTH });
    this.loadLevel(0);
    this.state.scene = 'menu';
    this.sync();
  }
  pause() { if (this.state.scene === 'playing') { this.state.scene = 'paused'; this.sync(); } }
  resume() { if (this.state.scene === 'paused') { this.state.scene = 'playing'; this.sync(); } }
  togglePause() { this.state.scene === 'paused' ? this.resume() : this.pause(); }
  next() {
    const s = this.state;
    if (s.scene !== 'levelDone') return;
    this.loadLevel(s.levelIdx + 1);
    this.sync();
  }

  cycle(i) {
    const s = this.state;
    if (s.scene !== 'playing' || s.moves <= 0) return false;
    const idx = i === undefined ? s.cursor : i;
    if (!cycleValve(s.valves, idx)) return false;
    s.cursor = idx;
    propagate(s);
    s.moves -= 1; // every cycle costs a move...
    const hits = checkExact(s);
    const refund = hits.length * (s.def.refund || 1);
    s.moves += refund; // ...and only exact matches give moves back
    s.score += hits.length * EXACT_SCORE;
    s.exactCount += hits.length;
    const v = s.valves[idx];
    s.events.push({ type: 'valve', x: v.x, y: v.y });
    for (const t of hits) s.events.push({ type: 'refund', n: s.def.refund || 1, x: t.c + 0.5, y: t.r + 0.5 });
    return true;
  }

  handleAction(a) {
    const s = this.state;
    switch (a.type) {
      case 'move': if (s.scene === 'playing') moveCursor(s, a.dx, a.dy); break;
      case 'cycle': this.cycle(); break;
      case 'pointer': {
        if (s.scene !== 'playing' || !this.renderer) break;
        const i = this.renderer.valveAt(s, a.x, a.y);
        if (i >= 0) this.cycle(i);
        break;
      }
      case 'pause': if (s.scene === 'playing' || s.scene === 'paused') this.togglePause(); break;
      case 'reset': this.resetLevel(); break;
      case 'start': this.start(); break;
      case 'restart': this.restart(); break;
      case 'menu': this.toMenu(); break;
      case 'resume': this.resume(); break;
      case 'continue': this.next(); break;
      default: break;
    }
    this.sync();
  }

  update(rawDt) {
    const s = this.state, dt = Math.min(Math.max(rawDt, 0), MAX_DT);
    if (s.scene === 'playing') {
      s.time += dt;
      updateTrays(s, dt);
      updateAnodes(s, dt);
      if (s.health <= 0) this.lose('glass');
      else if (allSterilized(s)) this.finishLevel();
      else if (s.moves <= 0 && !anyProgressing(s)) this.lose('moves');
    } else if (s.scene === 'levelDone') {
      s.advance -= dt;
      if (s.advance <= 0) this.next();
    }
    if (this.renderer && (s.scene === 'playing' || s.scene === 'levelDone' || s.scene === 'win')) this.renderer.update(dt, s);
    if (this.renderer) for (const e of s.events) this.renderer.handle(e, s);
    s.events.length = 0;
    this.sync();
  }

  lose(reason) {
    const s = this.state;
    s.scene = 'over'; s.over = reason;
    s.events.push({ type: 'lose' });
  }

  finishLevel() {
    const s = this.state;
    const moveBonus = s.moves * MOVE_BONUS, healthBonus = s.health * HEALTH_BONUS;
    s.score += moveBonus + healthBonus;
    s.summary = { moveBonus, healthBonus, exact: s.exactCount, movesLeft: s.moves };
    if (s.levelIdx >= this.levels.length - 1) { s.scene = 'win'; s.events.push({ type: 'win' }); }
    else { s.scene = 'levelDone'; s.advance = AUTO_ADVANCE; s.events.push({ type: 'levelDone' }); }
  }

  sync() {
    if (!this.ui) return;
    this.ui.hud(this.state);
    if (this.shownScene !== this.state.scene) { this.shownScene = this.state.scene; this.ui.scene(this.state); }
  }
}
