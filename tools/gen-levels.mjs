// Optional helper: derives tray bands from a solution and writes src/levels.js.
// Run: node tools/gen-levels.mjs   (src/levels.js is plain data and can also be edited by hand)
import fs from 'node:fs';
const T = {
  amber: { key: 'amber', name: 'Amber glow', bg: ['#1b1007', '#3a2209'], glow: '#ffb347', pipe: '#c98a3a' },
  blue: { key: 'blue', name: 'Cold blue', bg: ['#07131f', '#0c2a44'], glow: '#5fc8ff', pipe: '#6f9fc4' },
  copper: { key: 'copper', name: 'Copper', bg: ['#1a0d08', '#40200f'], glow: '#ff8a5c', pipe: '#c0693c' },
  violet: { key: 'violet', name: 'Violet plasma', bg: ['#120a1f', '#2c1446'], glow: '#c58bff', pipe: '#9a6fd0' },
  green: { key: 'green', name: 'Green phosphor', bg: ['#04140a', '#0a3319'], glow: '#5dff8f', pipe: '#4fae6c' },
  gold: { key: 'gold', name: 'White-hot gold', bg: ['#1c1a10', '#4a4220'], glow: '#fff3b0', pipe: '#e8c860' },
};
const specs = [
  { name: 'First Steam', diff: 'Easy', theme: T.amber, cols: 2, rows: 2, budget: 8, ster: 1.0,
    hint: 'Cycle valves until each gauge needle sits in its green band. Hit the white tick exactly to win a move back.',
    feeds: [[0, 1], [2, 3], [1, 3]], sol: [2, 1, 1], anodes: [] },
  { name: 'Shared Lines', diff: 'Easy+', theme: T.blue, cols: 3, rows: 2, budget: 7, ster: 1.0,
    hint: 'Valves share chambers. The bottom-right tray has a one-notch band: it needs an exact match.',
    feeds: [[0, 3], [1, 4], [2, 5], [0, 1, 2], [3, 4, 5]], sol: [1, 2, 1, 1, 0], exact: [5], anodes: [] },
  { name: 'First Glow', diff: 'Medium', theme: T.copper, cols: 3, rows: 2, budget: 9, ster: 1.0,
    hint: 'A glass anode heats up slowly. Watch its warning ring; its cooling valve is outlined.',
    feeds: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [2, 5]], sol: [2, 1, 0, 2, 1, 1],
    anodes: [{ x: 1, y: 1, cool: 1, base: 0.05, boost: 0, safe: 9, coolRate: 0.1 }] },
  { name: 'Crossfire', diff: 'Medium+', theme: T.violet, cols: 3, rows: 3, budget: 8, ster: 1.0,
    hint: 'Two anodes and valves that feed many trays. Exact matches pay for the moves you need.',
    feeds: [[0, 1, 3, 4], [1, 2, 4, 5], [3, 4, 6, 7], [4, 5, 7, 8], [0, 2, 4], [6, 8, 4]], sol: [2, 0, 1, 1, 2, 0],
    anodes: [{ x: 1, y: 0.5, cool: 0, base: 0.06, boost: 0.03, safe: 3, coolRate: 0.1 },
             { x: 2, y: 2.5, cool: 3, base: 0.06, boost: 0.03, safe: 3, coolRate: 0.1 }] },
  { name: 'Overlap', diff: 'Hard', theme: T.green, cols: 4, rows: 3, budget: 11, ster: 1.0,
    hint: 'Anodes run hotter when the trays beside them are over-pressured. Bands overlap, so order matters.',
    feeds: [[0, 1, 4, 5], [1, 2, 5, 6], [2, 3, 6, 7], [4, 5, 8, 9], [5, 6, 9, 10], [6, 7, 10, 11], [0, 4, 8]],
    sol: [2, 1, 1, 1, 2, 1, 1], wide: true,
    anodes: [{ x: 2, y: 0.5, cool: 1, base: 0.04, boost: 0.05, safe: 2, coolRate: 0.08 },
             { x: 2, y: 2.5, cool: 4, base: 0.04, boost: 0.05, safe: 2, coolRate: 0.08 }] },
  { name: 'White-Hot Core', diff: 'Final', theme: T.gold, cols: 4, rows: 4, budget: 16, ster: 1.0,
    hint: 'Everything at once. The marked centre tray stays sealed until every other tray is sterilized.',
    feeds: [[0, 1, 4, 5], [2, 3, 6, 7], [5, 6, 9, 10], [8, 9, 12, 13], [10, 11, 14, 15], [1, 2, 5, 6], [4, 5, 8, 9], [6, 7, 10, 11]],
    sol: [2, 1, 1, 2, 1, 1, 2, 1], sealed: [5],
    anodes: [{ x: 2, y: 0.5, cool: 5, base: 0.04, boost: 0.04, safe: 3, coolRate: 0.08 },
             { x: 2, y: 3.5, cool: 3, base: 0.04, boost: 0.04, safe: 3, coolRate: 0.08 },
             { x: 3, y: 0.5, cool: 1, base: 0.04, boost: 0.04, safe: 3, coolRate: 0.08 }] },
];
const r2 = (n) => Math.round(n * 100) / 100;
const levels = specs.map((s, id) => {
  const n = s.cols * s.rows;
  const centre = (i) => [(i % s.cols) + 0.5, Math.floor(i / s.cols) + 0.5];
  const p = Array(n).fill(0);
  s.feeds.forEach((f, v) => f.forEach((t) => (p[t] += s.sol[v])));
  const trays = p.map((pr, i) => {
    const wide = s.wide ? [1, 1] : s.exact?.includes(i) ? [0, 0] : [0, 1];
    return { c: i % s.cols, r: Math.floor(i / s.cols), min: Math.max(1, pr - wide[0]), max: Math.min(9, pr + wide[1]), target: pr, ...(s.sealed?.includes(i) ? { sealed: true } : {}) };
  });
  const valves = s.feeds.map((f) => {
    const cs = f.map(centre);
    let x = cs.reduce((a, c) => a + c[0], 0) / f.length, y = cs.reduce((a, c) => a + c[1], 0) / f.length;
    if (f.length === 1) y += 0.36;
    return { x: r2(x), y: r2(y), feeds: f };
  });
  const anodes = s.anodes.map((a) => ({ ...a, near: [...Array(n).keys()].filter((i) => Math.hypot(centre(i)[0] - a.x, centre(i)[1] - a.y) <= 0.8) }));
  const solution = s.sol.flatMap((k, v) => Array(k).fill(v));
  return { id: id + 1, name: s.name, difficulty: s.diff, hint: s.hint, theme: s.theme, cols: s.cols, rows: s.rows, budget: s.budget, sterTime: s.ster, valves, trays, anodes, solution };
});
const line = (o) => JSON.stringify(o);
let out = '// Pure level data. Adding a level means appending one object here; no other file changes.\n// valves[].feeds = tray indices (row-major). anodes[].cool = index of the cooling valve.\n// solution = a known-good valve cycle order, used by the tests.\nexport const LEVELS = [\n';
for (const L of levels) {
  out += ' {\n';
  for (const k of ['id', 'name', 'difficulty', 'hint', 'theme', 'cols', 'rows', 'budget', 'sterTime']) out += `  ${k}: ${line(L[k])},\n`;
  for (const k of ['valves', 'trays', 'anodes']) out += `  ${k}: [\n${L[k].map((o) => '   ' + line(o)).join(',\n')}${L[k].length ? '\n' : ''}  ],\n`;
  out += `  solution: ${line(L.solution)},\n },\n`;
}
fs.writeFileSync(new URL('../src/levels.js', import.meta.url), out + '];\n');
console.log('wrote src/levels.js');
