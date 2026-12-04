// Headless tests: node tests/run-tests.mjs  (no browser, no DOM)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (cond, msg) => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); };
const files = fs.readdirSync(path.join(root, 'src')).map((f) => path.join('src', f));

// 1. syntax + import resolution
for (const f of files) {
  let good = true;
  try { execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }); } catch { good = false; }
  ok(good, `syntax ${f}`);
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  for (const m of src.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) ok(fs.existsSync(path.resolve(root, path.dirname(f), m[1])), `import ${f} -> ${m[1]}`);
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(fs.existsSync(path.join(root, 'src/main.js')) && /type="module" src="src\/main.js"/.test(html), 'index.html loads src/main.js as a module');
const ids = [...fs.readFileSync(path.join(root, 'src/main.js'), 'utf8').matchAll(/\$\('(\w+)'\)|set\('(\w+)'/g)].map((m) => m[1] || m[2]);
ok(ids.every((id) => html.includes(`id="${id}"`)), 'every element id used by main.js exists in index.html');

const imp = (f) => import(pathToFileURL(path.join(root, f)).href);
const { Game } = await imp('src/game.js');
const { LEVELS } = await imp('src/levels.js');
const { Renderer } = await imp('src/renderer.js');
await imp('src/input.js');

const mkGame = (extra = {}) => new Game({ raf: null, ...extra });
const sim = (g, secs) => { for (let t = 0; t < secs && g.state.scene === 'playing'; t += 0.05) g.update(0.05); };
const solve = (g, gap = 1.1) => {
  const def = g.state.def;
  for (const v of def.solution) { g.state.cursor = v; g.cycle(); sim(g, gap); }
  sim(g, 8);
};

// 2. full flow with scripted solutions
const g = mkGame();
ok(g.state.scene === 'menu', 'starts on menu');
g.start();
for (let i = 0; i < LEVELS.length; i++) {
  const def = g.state.def, health0 = g.state.health;
  ok(g.state.levelIdx === i && g.state.scene === 'playing', `level ${i + 1} loaded (${def.name})`);
  solve(g);
  const s = g.state;
  const expected = i === LEVELS.length - 1 ? 'win' : 'levelDone';
  ok(s.scene === expected && s.health === health0, `level ${i + 1} solved within budget (${def.budget}), moves left ${s.moves}, health ${s.health}, scene ${s.scene}`);
  if (i < LEVELS.length - 1) g.handleAction({ type: 'continue' });
}
ok(g.state.scene === 'win' && g.state.score > 0, `victory screen reached, score ${g.state.score}`);

// level-done auto progression
const ga = mkGame(); ga.start(); solve(ga);
for (let t = 0; t < 6 && ga.state.scene === 'levelDone'; t += 0.05) ga.update(0.05);
ok(ga.state.levelIdx === 1 && ga.state.scene === 'playing', 'level-complete auto-advances');

// 3. game over: out of moves, and glass
const gm = mkGame(); gm.start();
for (let i = 0; i < 200 && gm.state.scene === 'playing'; i++) { gm.cycle(0); sim(gm, 0.2); }
sim(gm, 3);
ok(gm.state.scene === 'over' && gm.state.over === 'moves' && gm.state.moves === 0, 'game over: out of moves');
const gg = mkGame(); gg.start(2); sim(gg, 120);
ok(gg.state.scene === 'over' && gg.state.over === 'glass' && gg.state.health === 0, 'game over: glass shattered');

// 4. refund rule (level 1: t0 target 2 at valve0=2, t1 target 3 at valve0=3)
const gr = mkGame(); gr.start(); const b = gr.state.def.budget;
gr.cycle(0); ok(gr.state.moves === b - 1, 'non-exact move refunds nothing');
gr.cycle(0); ok(gr.state.moves === b - 1, 'exact match refunds one move');
gr.cycle(0); ok(gr.state.moves === b - 1, 'next exact match (other tray) refunds again');
gr.cycle(0); ok(gr.state.moves === b - 2, 'leaving exact refunds nothing');

// 5. pause freezes, reset level, restart, menu, single raf
const gp = mkGame(); gp.start(2); gp.cycle(0); sim(gp, 2);
const heat = gp.state.anodes[0].heat; gp.handleAction({ type: 'pause' });
for (let i = 0; i < 100; i++) gp.update(0.05);
ok(gp.state.scene === 'paused' && gp.state.anodes[0].heat === heat && heat > 0, 'pause freezes anode heat');
const g1 = mkGame(); g1.start(); g1.cycle(0); g1.cycle(0); sim(g1, 0.4);
const prog = g1.state.trays[0].progress; g1.handleAction({ type: 'pause' });
for (let i = 0; i < 40; i++) g1.update(0.05);
ok(prog > 0 && g1.state.trays[0].progress === prog, 'pause freezes sterilize bars');
g1.handleAction({ type: 'pause' }); sim(g1, 0.2);
ok(g1.state.scene === 'playing' && g1.state.trays[0].progress > prog, 'resume continues sterilizing');
const gs = mkGame(); gs.start(); solve(gs); gs.handleAction({ type: 'continue' }); gs.cycle(0);
const sc0 = gs.state.levelStartScore; gs.handleAction({ type: 'reset' });
ok(gs.state.levelIdx === 1 && gs.state.moves === gs.state.def.budget && gs.state.valves.every((v) => !v.setting) && gs.state.score === sc0, 'reset level restores moves, valves, trays and score');
gs.handleAction({ type: 'restart' });
const st = gs.state;
ok(st.levelIdx === 0 && st.score === 0 && st.health === 3 && st.moves === LEVELS[0].budget && st.trays.every((t) => !t.done && t.progress === 0) && st.valves.length === LEVELS[0].valves.length && st.trays.length === 4, 'restart resets everything, no duplicated objects');
gs.handleAction({ type: 'menu' }); ok(gs.state.scene === 'menu', 'return to menu');
let raf = 0, cb = null; const gf = new Game({ raf: (f) => { raf++; cb = f; } });
cb(16); cb(32); const afterFrames = raf; gf.start(); gf.restart(); gf.start(3); gf.toMenu(); gf.resetLevel();
ok(afterFrames === 3 && raf === 3, 'exactly one rAF chain; restarts/level changes add none');
gf.start(); gf.state.cursor = 0;
for (const [dx, dy] of [[-1, 0], [0, -1], [-1, 0], [0, -1]]) gf.handleAction({ type: 'move', dx, dy });
ok(gf.state.cursor >= 0 && gf.state.cursor < gf.state.valves.length, 'cursor stays on the board');
const gd = mkGame(); gd.start(); gd.update(5);
ok(gd.state.time <= 0.05 + 1e-9, 'delta time is capped');
for (const L of LEVELS) { const gl = mkGame(); gl.start(LEVELS.indexOf(L)); for (let i = 0; i < 40; i++) gl.cycle(i % L.valves.length);
  ok(gl.state.valves.every((v) => v.setting >= 0 && v.setting <= 4) && gl.state.trays.every((t) => t.pressure >= 0 && t.pressure <= 9), `level ${L.id} settings/pressures in range`); }

// 6. renderer against a mock 2D context (no real browser)
const mk = () => new Proxy(function () {}, { get: (_, k) => (k === 'canvas' ? undefined : mk()), set: () => true, apply: () => mk() });
const canvas = { clientWidth: 900, clientHeight: 600, width: 0, height: 0, getContext: () => mk() };
let rendererOk = true;
try {
  const gr2 = new Game({ raf: null, renderer: new Renderer(canvas) });
  gr2.start(5); solve(gr2); for (let i = 0; i < 40; i++) { gr2.update(0.05); gr2.renderer.draw(gr2.state); }
  for (let i = 0; i < 6; i++) { gr2.start(i); gr2.cycle(0); gr2.update(0.05); gr2.renderer.draw(gr2.state); gr2.renderer.valveAt(gr2.state, 100, 100); }
} catch (e) { rendererOk = false; console.log(e); }
ok(rendererOk, 'renderer draws every level and the victory scene without throwing (mock canvas)');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
