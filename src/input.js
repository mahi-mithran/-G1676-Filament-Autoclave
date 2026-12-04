// Keyboard, pointer and on-screen buttons. Only reports actions; owns no game rules.
const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput({ root, canvas, onAction }) {
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); onAction({ type: 'pause' }); return; }
    if (e.code === 'KeyR') { onAction({ type: 'reset' }); return; }
    if (MOVES[e.code]) { e.preventDefault(); onAction({ type: 'move', dx: MOVES[e.code][0], dy: MOVES[e.code][1] }); return; }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (e.target && e.target.tagName === 'BUTTON') return; // focused buttons activate natively
      e.preventDefault();
      if (!e.repeat) onAction({ type: 'cycle' });
    }
  };
  const onPointer = (e) => {
    const r = canvas.getBoundingClientRect();
    onAction({ type: 'pointer', x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const onClick = (e) => {
    const b = e.target.closest && e.target.closest('[data-action]');
    if (!b || !root.contains(b)) return;
    const type = b.dataset.action;
    if (type === 'move') onAction({ type, dx: Number(b.dataset.dx), dy: Number(b.dataset.dy) });
    else onAction({ type });
  };
  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);
  root.addEventListener('click', onClick);
  return {
    destroy() {
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerdown', onPointer);
      root.removeEventListener('click', onClick);
    },
  };
}
