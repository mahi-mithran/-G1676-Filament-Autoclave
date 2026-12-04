# Filament Autoclave

Action-puzzle, easy. In a vacuum-tube laboratory you cycle brass steam valves around tungsten-glow autoclaves and sterilize sealed trays inside safe pressure bands. Every valve cycle costs a move; landing a tray on its exact target pressure refunds one. Glass anodes heat up between the chambers and crack if you ignore them.

## Run it
ES modules do not load from `file://`, so serve the folder:

    python3 -m http.server 8000      # then open http://localhost:8000
    # or use VS Code Live Server, or: npx serve

## Rules
- A valve has settings 0 to 4; one cycle moves it up one (4 wraps to 0). Tray pressure = sum of the settings of the valves feeding it (max 9).
- A tray fills its sterilize bar while pressure is inside its green band and resets if it leaves. Sterilized trays stay sterilized.
- Each cycle costs 1 move. Each tray that newly lands exactly on its white tick gives 1 move back. No moves left and nothing sterilizing means you lose.
- Anodes heat over time, faster when neighbouring pressure is above their safe level, and cool when their outlined (blue ring) valve is opened. A warning ring flashes at 65% heat. At 100% the glass cracks: -1 glass, nearby tray progress resets. Glass is 3; at 0 you lose.
- Score: +100 per tray, +50 per exact match, +20 per move left and +100 per glass left at level end.

## Controls
Arrows / WASD move the valve cursor, Space / Enter cycle it, click or tap a valve to select and cycle, R resets the level, Esc pauses. On touch devices an on-screen pad and Cycle button appear.

## Levels
| # | Name | Board | Budget | Challenge |
|---|------|-------|--------|-----------|
| 1 | First Steam | 2x2, 3 valves | 8 | Bands and exact-match refunds, no anodes |
| 2 | Shared Lines | 3x2, 5 valves | 7 | Shared valves, one tray with a one-notch band |
| 3 | First Glow | 3x2, 6 valves | 9 | First anode, slow heating, cooling valve |
| 4 | Crossfire | 3x3, 6 valves | 8 | Two anodes, valves feeding 3 to 4 trays |
| 5 | Overlap | 4x3, 7 valves | 11 | Pressure-sensitive anodes, overlapping bands |
| 6 | White-Hot Core | 4x4, 8 valves | 16 | Three anodes, centre tray sealed until the rest are done |

## Structure
    index.html          markup, screens and overlays
    styles/main.css     styling, per-level themes, responsive, reduced motion
    src/main.js         entry: DOM lookup, HUD/overlay adapter, creates Game, listeners once
    src/game.js         state, scenes, the single rAF loop, score, health, restart
    src/levels.js       the 6 levels as data
    src/input.js        keyboard / pointer / button actions
    src/renderer.js     canvas drawing, steam, shake
    src/valves.js  src/trays.js  src/anodes.js    rules
    tests/run-tests.mjs headless tests    tools/gen-levels.mjs  optional level data generator
    package.json        only sets "type": "module" so Node can run the tests

## Tests
`node tests/run-tests.mjs` (Node 18+). Last run: 56 passed, 0 failed. It covers syntax and import paths of every file, a full scripted run of all 6 levels to the victory screen without losing glass, auto-advance, game over by moves and by glass, the refund rule, pause freezing heat and sterilize bars, level reset, restart, menu, one rAF chain, delta cap, value ranges, and the renderer drawing every level against a mock canvas.

Not tested: the real look and feel in a browser, actual keyboard/mouse/touch events (input.js is only syntax- and import-checked), the DOM overlays and focus behaviour, and performance. Solvability is proven by one scripted solution per level, not by an exhaustive solver, and the scripts cycle valves at a steady pace; slower play can overheat anodes, which is the intended pressure.
