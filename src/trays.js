// Pressure bands, sterilize progress, exact-match detection. Receives the state as an argument.
export const inBand = (t) => t.pressure >= t.min && t.pressure <= t.max;

export function createTrays(def) {
  return def.trays.map((t, i) => ({
    id: i, c: t.c, r: t.r, min: t.min, max: t.max, target: t.target,
    sealed: !!t.sealed, pressure: 0, progress: 0, done: false, exact: false,
  }));
}

export function updateTrays(state, dt) {
  for (const t of state.trays) {
    if (t.sealed || t.done) continue;
    if (inBand(t)) {
      t.progress += dt / state.def.sterTime;
      if (t.progress >= 1) {
        t.progress = 1; t.done = true; state.score += 100;
        state.events.push({ type: 'sterilized', x: t.c + 0.5, y: t.r + 0.5 });
      }
    } else t.progress = 0; // leaving the band resets progress
  }
  const sealed = state.trays.filter((t) => t.sealed);
  if (sealed.length && state.trays.every((t) => t.sealed || t.done)) {
    for (const t of sealed) {
      t.sealed = false;
      state.events.push({ type: 'unseal', x: t.c + 0.5, y: t.r + 0.5 });
    }
  }
}

// Returns trays that just became exactly on target (these refund moves).
export function checkExact(state) {
  const hits = [];
  for (const t of state.trays) {
    const now = !t.done && !t.sealed && t.pressure === t.target;
    if (now && !t.exact) hits.push(t);
    t.exact = now;
  }
  return hits;
}

export const allSterilized = (state) => state.trays.length > 0 && state.trays.every((t) => t.done);
export const anyProgressing = (state) => state.trays.some((t) => !t.done && !t.sealed && inBand(t));
