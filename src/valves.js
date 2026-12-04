// Valve settings, cycling and pressure propagation. Receives the state as an argument.
export const MAX_SETTING = 4;
export const MAX_PRESSURE = 9;

export function createValves(def) {
  return def.valves.map((v) => ({ x: v.x, y: v.y, feeds: v.feeds.slice(), setting: 0 }));
}

export function cycleValve(valves, i) {
  const v = valves[i];
  if (!v) return false;
  v.setting = (v.setting + 1) % (MAX_SETTING + 1);
  return true;
}

// Every tray's pressure is the sum of the settings of the valves feeding it, clamped.
export function propagate(state) {
  for (const t of state.trays) t.pressure = 0;
  for (const v of state.valves) {
    for (const f of v.feeds) {
      const t = state.trays[f];
      if (t) t.pressure = Math.min(MAX_PRESSURE, t.pressure + v.setting);
    }
  }
}

// Moves the valve cursor to the nearest valve in a direction. Never leaves the valve set.
export function moveCursor(state, dx, dy) {
  const cur = state.valves[state.cursor];
  if (!cur) return state.cursor;
  let best = state.cursor;
  let bestScore = Infinity;
  state.valves.forEach((v, i) => {
    if (i === state.cursor) return;
    const ax = v.x - cur.x, ay = v.y - cur.y;
    const along = ax * dx + ay * dy;
    if (along <= 0.01) return;
    const perp = Math.abs(ax * dy - ay * dx);
    const score = along + 2 * perp;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  state.cursor = best;
  return best;
}
