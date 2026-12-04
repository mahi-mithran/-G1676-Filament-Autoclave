// Pure level data. Adding a level means appending one object here; no other file changes.
// valves[].feeds = tray indices (row-major). anodes[].cool = index of the cooling valve.
// solution = a known-good valve cycle order, used by the tests.
export const LEVELS = [
 {
  id: 1,
  name: "First Steam",
  difficulty: "Easy",
  hint: "Cycle valves until each gauge needle sits in its green band. Hit the white tick exactly to win a move back.",
  theme: {"key":"amber","name":"Amber glow","bg":["#1b1007","#3a2209"],"glow":"#ffb347","pipe":"#c98a3a"},
  cols: 2,
  rows: 2,
  budget: 8,
  sterTime: 1,
  valves: [
   {"x":1,"y":0.5,"feeds":[0,1]},
   {"x":1,"y":1.5,"feeds":[2,3]},
   {"x":1.5,"y":1,"feeds":[1,3]}
  ],
  trays: [
   {"c":0,"r":0,"min":2,"max":3,"target":2},
   {"c":1,"r":0,"min":3,"max":4,"target":3},
   {"c":0,"r":1,"min":1,"max":2,"target":1},
   {"c":1,"r":1,"min":2,"max":3,"target":2}
  ],
  anodes: [
  ],
  solution: [0,0,1,2],
 },
 {
  id: 2,
  name: "Shared Lines",
  difficulty: "Easy+",
  hint: "Valves share chambers. The bottom-right tray has a one-notch band: it needs an exact match.",
  theme: {"key":"blue","name":"Cold blue","bg":["#07131f","#0c2a44"],"glow":"#5fc8ff","pipe":"#6f9fc4"},
  cols: 3,
  rows: 2,
  budget: 7,
  sterTime: 1,
  valves: [
   {"x":0.5,"y":1,"feeds":[0,3]},
   {"x":1.5,"y":1,"feeds":[1,4]},
   {"x":2.5,"y":1,"feeds":[2,5]},
   {"x":1.5,"y":0.5,"feeds":[0,1,2]},
   {"x":1.5,"y":1.5,"feeds":[3,4,5]}
  ],
  trays: [
   {"c":0,"r":0,"min":2,"max":3,"target":2},
   {"c":1,"r":0,"min":3,"max":4,"target":3},
   {"c":2,"r":0,"min":2,"max":3,"target":2},
   {"c":0,"r":1,"min":1,"max":2,"target":1},
   {"c":1,"r":1,"min":2,"max":3,"target":2},
   {"c":2,"r":1,"min":1,"max":1,"target":1}
  ],
  anodes: [
  ],
  solution: [0,1,1,2,3],
 },
 {
  id: 3,
  name: "First Glow",
  difficulty: "Medium",
  hint: "A glass anode heats up slowly. Watch its warning ring; its cooling valve is outlined.",
  theme: {"key":"copper","name":"Copper","bg":["#1a0d08","#40200f"],"glow":"#ff8a5c","pipe":"#c0693c"},
  cols: 3,
  rows: 2,
  budget: 9,
  sterTime: 1,
  valves: [
   {"x":1,"y":0.5,"feeds":[0,1]},
   {"x":2,"y":0.5,"feeds":[1,2]},
   {"x":1,"y":1.5,"feeds":[3,4]},
   {"x":2,"y":1.5,"feeds":[4,5]},
   {"x":0.5,"y":1,"feeds":[0,3]},
   {"x":2.5,"y":1,"feeds":[2,5]}
  ],
  trays: [
   {"c":0,"r":0,"min":3,"max":4,"target":3},
   {"c":1,"r":0,"min":3,"max":4,"target":3},
   {"c":2,"r":0,"min":2,"max":3,"target":2},
   {"c":0,"r":1,"min":1,"max":2,"target":1},
   {"c":1,"r":1,"min":2,"max":3,"target":2},
   {"c":2,"r":1,"min":3,"max":4,"target":3}
  ],
  anodes: [
   {"x":1,"y":1,"cool":1,"base":0.05,"boost":0,"safe":9,"coolRate":0.1,"near":[0,1,3,4]}
  ],
  solution: [0,0,1,3,3,4,5],
 },
 {
  id: 4,
  name: "Crossfire",
  difficulty: "Medium+",
  hint: "Two anodes and valves that feed many trays. Exact matches pay for the moves you need.",
  theme: {"key":"violet","name":"Violet plasma","bg":["#120a1f","#2c1446"],"glow":"#c58bff","pipe":"#9a6fd0"},
  cols: 3,
  rows: 3,
  budget: 8,
  sterTime: 1,
  valves: [
   {"x":1,"y":1,"feeds":[0,1,3,4]},
   {"x":2,"y":1,"feeds":[1,2,4,5]},
   {"x":1,"y":2,"feeds":[3,4,6,7]},
   {"x":2,"y":2,"feeds":[4,5,7,8]},
   {"x":1.5,"y":0.83,"feeds":[0,2,4]},
   {"x":1.5,"y":2.17,"feeds":[6,8,4]}
  ],
  trays: [
   {"c":0,"r":0,"min":4,"max":5,"target":4},
   {"c":1,"r":0,"min":2,"max":3,"target":2},
   {"c":2,"r":0,"min":2,"max":3,"target":2},
   {"c":0,"r":1,"min":3,"max":4,"target":3},
   {"c":1,"r":1,"min":6,"max":7,"target":6},
   {"c":2,"r":1,"min":1,"max":2,"target":1},
   {"c":0,"r":2,"min":1,"max":2,"target":1},
   {"c":1,"r":2,"min":2,"max":3,"target":2},
   {"c":2,"r":2,"min":1,"max":2,"target":1}
  ],
  anodes: [
   {"x":1,"y":0.5,"cool":0,"base":0.06,"boost":0.03,"safe":3,"coolRate":0.1,"near":[0,1]},
   {"x":2,"y":2.5,"cool":3,"base":0.06,"boost":0.03,"safe":3,"coolRate":0.1,"near":[7,8]}
  ],
  solution: [0,0,2,3,4,4],
 },
 {
  id: 5,
  name: "Overlap",
  difficulty: "Hard",
  hint: "Anodes run hotter when the trays beside them are over-pressured. Bands overlap, so order matters.",
  theme: {"key":"green","name":"Green phosphor","bg":["#04140a","#0a3319"],"glow":"#5dff8f","pipe":"#4fae6c"},
  cols: 4,
  rows: 3,
  budget: 11,
  sterTime: 1,
  valves: [
   {"x":1,"y":1,"feeds":[0,1,4,5]},
   {"x":2,"y":1,"feeds":[1,2,5,6]},
   {"x":3,"y":1,"feeds":[2,3,6,7]},
   {"x":1,"y":2,"feeds":[4,5,8,9]},
   {"x":2,"y":2,"feeds":[5,6,9,10]},
   {"x":3,"y":2,"feeds":[6,7,10,11]},
   {"x":0.5,"y":1.5,"feeds":[0,4,8]}
  ],
  trays: [
   {"c":0,"r":0,"min":2,"max":4,"target":3},
   {"c":1,"r":0,"min":2,"max":4,"target":3},
   {"c":2,"r":0,"min":1,"max":3,"target":2},
   {"c":3,"r":0,"min":1,"max":2,"target":1},
   {"c":0,"r":1,"min":3,"max":5,"target":4},
   {"c":1,"r":1,"min":5,"max":7,"target":6},
   {"c":2,"r":1,"min":4,"max":6,"target":5},
   {"c":3,"r":1,"min":1,"max":3,"target":2},
   {"c":0,"r":2,"min":1,"max":3,"target":2},
   {"c":1,"r":2,"min":2,"max":4,"target":3},
   {"c":2,"r":2,"min":2,"max":4,"target":3},
   {"c":3,"r":2,"min":1,"max":2,"target":1}
  ],
  anodes: [
   {"x":2,"y":0.5,"cool":1,"base":0.04,"boost":0.05,"safe":2,"coolRate":0.08,"near":[1,2]},
   {"x":2,"y":2.5,"cool":4,"base":0.04,"boost":0.05,"safe":2,"coolRate":0.08,"near":[9,10]}
  ],
  solution: [0,0,1,2,3,4,4,5,6],
 },
 {
  id: 6,
  name: "White-Hot Core",
  difficulty: "Final",
  hint: "Everything at once. The marked centre tray stays sealed until every other tray is sterilized.",
  theme: {"key":"gold","name":"White-hot gold","bg":["#1c1a10","#4a4220"],"glow":"#fff3b0","pipe":"#e8c860"},
  cols: 4,
  rows: 4,
  budget: 16,
  sterTime: 1,
  valves: [
   {"x":1,"y":1,"feeds":[0,1,4,5]},
   {"x":3,"y":1,"feeds":[2,3,6,7]},
   {"x":2,"y":2,"feeds":[5,6,9,10]},
   {"x":1,"y":3,"feeds":[8,9,12,13]},
   {"x":3,"y":3,"feeds":[10,11,14,15]},
   {"x":2,"y":1,"feeds":[1,2,5,6]},
   {"x":1,"y":2,"feeds":[4,5,8,9]},
   {"x":3,"y":2,"feeds":[6,7,10,11]}
  ],
  trays: [
   {"c":0,"r":0,"min":2,"max":3,"target":2},
   {"c":1,"r":0,"min":3,"max":4,"target":3},
   {"c":2,"r":0,"min":2,"max":3,"target":2},
   {"c":3,"r":0,"min":1,"max":2,"target":1},
   {"c":0,"r":1,"min":4,"max":5,"target":4},
   {"c":1,"r":1,"min":6,"max":7,"target":6,"sealed":true},
   {"c":2,"r":1,"min":4,"max":5,"target":4},
   {"c":3,"r":1,"min":2,"max":3,"target":2},
   {"c":0,"r":2,"min":4,"max":5,"target":4},
   {"c":1,"r":2,"min":5,"max":6,"target":5},
   {"c":2,"r":2,"min":3,"max":4,"target":3},
   {"c":3,"r":2,"min":2,"max":3,"target":2},
   {"c":0,"r":3,"min":2,"max":3,"target":2},
   {"c":1,"r":3,"min":2,"max":3,"target":2},
   {"c":2,"r":3,"min":1,"max":2,"target":1},
   {"c":3,"r":3,"min":1,"max":2,"target":1}
  ],
  anodes: [
   {"x":2,"y":0.5,"cool":5,"base":0.04,"boost":0.04,"safe":3,"coolRate":0.08,"near":[1,2]},
   {"x":2,"y":3.5,"cool":3,"base":0.04,"boost":0.04,"safe":3,"coolRate":0.08,"near":[13,14]},
   {"x":3,"y":0.5,"cool":1,"base":0.04,"boost":0.04,"safe":3,"coolRate":0.08,"near":[2,3]}
  ],
  solution: [0,0,1,2,3,3,4,5,6,6,7],
 },
];
