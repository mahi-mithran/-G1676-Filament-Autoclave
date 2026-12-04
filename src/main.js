// Entry point: finds the DOM, builds the UI adapter, creates the Game, attaches listeners once.
import { Game, MAX_HEALTH } from './game.js';
import { Renderer } from './renderer.js';
import { createInput } from './input.js';

const $ = (id) => document.getElementById(id);
const set = (id, v) => { const el = $(id); const t = String(v); if (el.textContent !== t) el.textContent = t; };
const OVERLAYS = { menu: 'menu', paused: 'pause', levelDone: 'levelDone', over: 'over', win: 'win' };
const REASONS = { moves: 'Out of moves. Every valve cycle costs one move; only exact matches give one back.', glass: 'The glass shattered. An anode overheated too many times: lower the pressure beside it or open its cooling valve.' };

const ui = {
  hud(s) {
    set('hudLevel', `${s.levelIdx + 1} / ${s.levels}`);
    set('hudScore', s.score);
    set('hudHealth', '◆'.repeat(s.health) + '◇'.repeat(MAX_HEALTH - s.health));
    set('hudMoves', s.moves);
    set('hudTrays', `${s.trays.filter((t) => t.done).length} / ${s.trays.length} trays`);
    set('hudName', s.def ? `${s.def.name} · ${s.def.difficulty}` : '');
    $('hudMoves').classList.toggle('low', s.moves <= 3);
  },
  scene(s) {
    document.body.dataset.theme = s.def.theme.key;
    document.body.dataset.scene = s.scene;
    for (const [scene, id] of Object.entries(OVERLAYS)) $(id).hidden = scene !== s.scene;
    $('objective').textContent = s.def.hint;
    if (s.scene === 'over') set('overReason', REASONS[s.over]), set('overScore', s.score);
    if (s.scene === 'levelDone') {
      set('doneTitle', `${s.def.name} sterilized`);
      set('doneBonus', `Moves left +${s.summary.moveBonus} · Glass +${s.summary.healthBonus} · Exact matches ${s.summary.exact}`);
      set('doneScore', s.score);
    }
    if (s.scene === 'win') set('winScore', s.score);
    const overlay = $(OVERLAYS[s.scene]);
    const btn = overlay && overlay.querySelector('button');
    if (btn) btn.focus();
  },
};

const canvas = $('board');
const renderer = new Renderer(canvas);
const game = new Game({ renderer, ui });
game.sync();
createInput({ root: document.body, canvas, onAction: (a) => game.handleAction(a) });
window.addEventListener('resize', () => renderer.resize());
if (typeof ResizeObserver === 'function') new ResizeObserver(() => renderer.resize()).observe(canvas);
