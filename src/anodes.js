// Anode heat build-up, warning phase, overheat damage and cooling.
export const WARN_HEAT = 0.65;
export const CRACK_RESET_HEAT = 0.3;

export function createAnodes(def) {
  return def.anodes.map((a) => ({ ...a, near: a.near.slice(), heat: 0, rate: 0, warned: false }));
}

export function updateAnodes(state, dt) {
  for (const a of state.anodes) {
    let pmax = 0;
    for (const i of a.near) pmax = Math.max(pmax, state.trays[i].pressure);
    const cool = state.valves[a.cool] ? state.valves[a.cool].setting : 0;
    a.rate = a.base + a.boost * Math.max(0, pmax - a.safe) - a.coolRate * cool;
    a.heat = Math.min(1, Math.max(0, a.heat + a.rate * dt));
    if (a.heat >= WARN_HEAT && !a.warned) {
      a.warned = true;
      state.events.push({ type: 'warn', x: a.x, y: a.y });
    } else if (a.heat < WARN_HEAT - 0.1) a.warned = false;
    if (a.heat >= 1) {
      state.health = Math.max(0, state.health - 1);
      a.heat = CRACK_RESET_HEAT; a.warned = false;
      for (const i of a.near) if (!state.trays[i].done) state.trays[i].progress = 0;
      state.events.push({ type: 'crack', x: a.x, y: a.y });
    }
  }
}
