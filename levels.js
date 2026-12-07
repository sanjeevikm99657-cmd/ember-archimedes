(function (global) {
  "use strict";

  // Direction enum for screw-pumps: 0 = UP, 1 = RIGHT, 2 = DOWN, 3 = LEFT
  const DIR = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
  };

  const LEVELS = [
    {
      id: 1,
      name: "Room I: Two-Node Hearth",
      subtitle: "Learn to rotate screw-pumps along a two-node archimedes with no charcoal drafts.",
      hint: "Rotate P1 & P2 to point UP (↑). Every 3rd activation reverses adjacent conveyors!",
      parActivations: 2,
      spawnInterval: 4.2,
      maxLostParcels: 3,
      maxHp: 3,
      playerSpawn: { x: 220, y: 565 },
      tap: { x: 115, y: 565, dir: 1 },
      catwalks: [
        { x: 90, y: 565, width: 455 },
        { x: 370, y: 435, width: 465 },
        { x: 690, y: 305, width: 310 }
      ],
      ladders: [
        { x: 495, yTop: 435, yBottom: 565 },
        { x: 805, yTop: 305, yBottom: 435 }
      ],
      conveyors: [
        { id: "C1", x: 115, y: 565, width: 275, dir: 1 },
        { id: "C2", x: 395, y: 435, width: 315, dir: 1 },
        { id: "C3", x: 715, y: 305, width: 220, dir: 1 }
      ],
      pumps: [
        { id: "P1", x: 415, y: 565, dir: DIR.LEFT, adj: ["C1", "C2"] },
        { id: "P2", x: 735, y: 435, dir: DIR.LEFT, adj: ["C2", "C3"] }
      ],
      cisterns: [
        { id: "A", x: 965, y: 305, quota: 3, label: "Upper Cistern" }
      ],
      drafts: []
    },
    {
      id: 2,
      name: "Room II: Bellows Reversal",
      subtitle: "Multi-node lift: time the 3rd activation reversal while dodging dying charcoal drafts.",
      hint: "Align P1 (2x CW -> ↑), then hit P2 on the 3rd beat to flip C2 (←) & C3 (→), then rotate P3 (↑).",
      parActivations: 4,
      spawnInterval: 4.6,
      maxLostParcels: 4,
      maxHp: 3,
      playerSpawn: { x: 825, y: 565 },
      tap: { x: 970, y: 565, dir: -1 },
      catwalks: [
        { x: 490, y: 565, width: 510 },
        { x: 270, y: 435, width: 490 },
        { x: 290, y: 305, width: 500 },
        { x: 630, y: 175, width: 370 }
      ],
      ladders: [
        { x: 560, yTop: 435, yBottom: 565 },
        { x: 455, yTop: 305, yBottom: 435 },
        { x: 755, yTop: 175, yBottom: 305 }
      ],
      conveyors: [
        { id: "C1", x: 675, y: 565, width: 290, dir: -1 },
        { id: "C2", x: 370, y: 435, width: 305, dir: 1 },
        { id: "C3", x: 325, y: 305, width: 330, dir: -1 },
        { id: "C4", x: 660, y: 175, width: 265, dir: 1 }
      ],
      pumps: [
        { id: "P1", x: 650, y: 565, dir: DIR.DOWN, adj: ["C1", "C2"] },
        { id: "P2", x: 345, y: 435, dir: DIR.LEFT, adj: ["C2", "C3"] },
        { id: "P3", x: 680, y: 305, dir: DIR.LEFT, adj: ["C3", "C4"] }
      ],
      cisterns: [
        { id: "A", x: 960, y: 175, quota: 4, label: "Bellows Cistern" }
      ],
      drafts: [
        { id: "D1", type: "patrol", y: 412, minX: 290, maxX: 735, speed: 150, radius: 22, phase: 0.0 },
        { id: "D2", type: "patrol", y: 282, minX: 310, maxX: 770, speed: 175, radius: 22, phase: 2.1 }
      ]
    },
    {
      id: 3,
      name: "Room III: Cross-Draft Crucible",
      subtitle: "Four-node ascent across three sweeping charcoal draft lanes.",
      hint: "Use two 3-beat cycles: P1(2x) + P2(1x) flips C2 & C3; then P3(2x) + P4(1x -> ←) flips C4 & C5!",
      parActivations: 6,
      spawnInterval: 4.8,
      maxLostParcels: 4,
      maxHp: 3,
      playerSpawn: { x: 185, y: 565 },
      tap: { x: 110, y: 565, dir: 1 },
      catwalks: [
        { x: 90, y: 565, width: 375 },
        { x: 280, y: 435, width: 405 },
        { x: 490, y: 305, width: 430 },
        { x: 150, y: 175, width: 740 }
      ],
      ladders: [
        { x: 415, yTop: 435, yBottom: 565 },
        { x: 640, yTop: 305, yBottom: 435 },
        { x: 760, yTop: 175, yBottom: 305 }
      ],
      conveyors: [
        { id: "C1", x: 110, y: 565, width: 200, dir: 1 },
        { id: "C2", x: 315, y: 435, width: 245, dir: -1 },
        { id: "C3", x: 565, y: 305, width: 245, dir: -1 },
        { id: "C4", x: 530, y: 175, width: 325, dir: 1 },
        { id: "C5", x: 215, y: 175, width: 265, dir: 1 }
      ],
      pumps: [
        { id: "P1", x: 335, y: 565, dir: DIR.DOWN, adj: ["C1", "C2"] },
        { id: "P2", x: 585, y: 435, dir: DIR.LEFT, adj: ["C2", "C3"] },
        { id: "P3", x: 835, y: 305, dir: DIR.DOWN, adj: ["C3", "C4"] },
        { id: "P4", x: 505, y: 175, dir: DIR.DOWN, adj: ["C4", "C5"] }
      ],
      cisterns: [
        { id: "A", x: 185, y: 175, quota: 5, label: "Crucible Cistern" }
      ],
      drafts: [
        { id: "D1", type: "patrol", y: 412, minX: 295, maxX: 660, speed: 165, radius: 22, phase: 0.4 },
        { id: "D2", type: "patrol", y: 282, minX: 505, maxX: 900, speed: 190, radius: 22, phase: 1.7 },
        { id: "D3", type: "patrol", y: 152, minX: 250, maxX: 865, speed: 205, radius: 22, phase: 3.0 }
      ]
    },
    {
      id: 4,
      name: "Room IV: Twin Cistern Forge",
      subtitle: "Split the upper conduit! Fill East Cistern first, then reverse C3 to feed West Cistern.",
      hint: "P1(1x) + P2(2x) flips C2 & C3 right -> fills East (3). Then rotate P3 3x CW to flip C3 left -> fills West (2)!",
      parActivations: 6,
      spawnInterval: 4.6,
      maxLostParcels: 4,
      maxHp: 3,
      playerSpawn: { x: 205, y: 565 },
      tap: { x: 115, y: 565, dir: 1 },
      catwalks: [
        { x: 90, y: 565, width: 375 },
        { x: 290, y: 435, width: 375 },
        { x: 280, y: 305, width: 565 },
        { x: 110, y: 175, width: 905 }
      ],
      ladders: [
        { x: 425, yTop: 435, yBottom: 565 },
        { x: 460, yTop: 305, yBottom: 435 },
        { x: 560, yTop: 175, yBottom: 305 }
      ],
      conveyors: [
        { id: "C1", x: 115, y: 565, width: 215, dir: 1 },
        { id: "C2", x: 335, y: 435, width: 200, dir: -1 },
        { id: "C3", x: 380, y: 305, width: 360, dir: -1 },
        { id: "C4", x: 180, y: 175, width: 195, dir: -1 },
        { id: "C5", x: 745, y: 175, width: 195, dir: 1 }
      ],
      pumps: [
        { id: "P1", x: 355, y: 565, dir: DIR.LEFT, adj: ["C1"] },
        { id: "P2", x: 560, y: 435, dir: DIR.DOWN, adj: ["C2", "C3"] },
        { id: "P3", x: 355, y: 305, dir: DIR.RIGHT, adj: ["C3"] },
        { id: "P4", x: 765, y: 305, dir: DIR.UP, adj: ["C3"] }
      ],
      cisterns: [
        { id: "A", x: 150, y: 175, quota: 2, label: "West Cistern" },
        { id: "B", x: 970, y: 175, quota: 3, label: "East Cistern" }
      ],
      drafts: [
        { id: "D1", type: "flue", x: 355, y: 542, width: 150, height: 42, period: 4.2, activeDur: 1.5, phase: 0.8 },
        { id: "D2", type: "patrol", y: 412, minX: 305, maxX: 645, speed: 170, radius: 22, phase: 0.2 },
        { id: "D3", type: "patrol", y: 282, minX: 300, maxX: 820, speed: 215, radius: 23, phase: 1.9 }
      ]
    },
    {
      id: 5,
      name: "Room V: Grand Bellows Masterwork",
      subtitle: "Five interlocking nodes, twin cisterns, and four relentless charcoal drafts.",
      hint: "Cycle 1: P1(2x)+P2(1x). Cycle 2: P3(2x)+P4(1x -> ←) fills West (3). Cycle 3: P5(3x -> →) fills East (3)!",
      parActivations: 9,
      spawnInterval: 4.8,
      maxLostParcels: 4,
      maxHp: 3,
      playerSpawn: { x: 860, y: 565 },
      tap: { x: 980, y: 565, dir: -1 },
      catwalks: [
        { x: 660, y: 565, width: 345 },
        { x: 390, y: 435, width: 410 },
        { x: 390, y: 305, width: 310 },
        { x: 110, y: 175, width: 905 }
      ],
      ladders: [
        { x: 685, yTop: 435, yBottom: 565 },
        { x: 515, yTop: 305, yBottom: 435 },
        { x: 465, yTop: 175, yBottom: 305 }
      ],
      conveyors: [
        { id: "C1", x: 760, y: 565, width: 215, dir: -1 },
        { id: "C2", x: 490, y: 435, width: 265, dir: 1 },
        { id: "C3", x: 445, y: 305, width: 130, dir: -1 },
        { id: "C4", x: 245, y: 175, width: 460, dir: 1 },
        { id: "C5", x: 755, y: 175, width: 180, dir: -1 }
      ],
      pumps: [
        { id: "P1", x: 735, y: 565, dir: DIR.DOWN, adj: ["C1", "C2"] },
        { id: "P2", x: 465, y: 435, dir: DIR.LEFT, adj: ["C2", "C3"] },
        { id: "P3", x: 600, y: 305, dir: DIR.DOWN, adj: ["C3", "C4"] },
        { id: "P4", x: 220, y: 175, dir: DIR.DOWN, adj: ["C4"] },
        { id: "P5", x: 730, y: 175, dir: DIR.DOWN, adj: ["C4", "C5"] }
      ],
      cisterns: [
        { id: "A", x: 160, y: 175, quota: 3, label: "West Cistern" },
        { id: "B", x: 965, y: 175, quota: 3, label: "East Cistern" }
      ],
      drafts: [
        { id: "D1", type: "patrol", y: 542, minX: 675, maxX: 955, speed: 160, radius: 21, phase: 0.5 },
        { id: "D2", type: "patrol", y: 412, minX: 405, maxX: 780, speed: 185, radius: 22, phase: 1.4 },
        { id: "D3", type: "flue", x: 545, y: 282, width: 180, height: 42, period: 3.8, activeDur: 1.45, phase: 0.0 },
        { id: "D4", type: "patrol", y: 152, minX: 205, maxX: 895, speed: 225, radius: 23, phase: 2.2 }
      ]
    }
  ];

  global.DIR = DIR;
  global.LEVELS = LEVELS;
})(window);
