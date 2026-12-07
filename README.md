# G1210: Ember Archimedes

A 5-level, single-screen 2D HTML5 Canvas logic-action puzzle game set in blacksmith bellows rooms.

## Objective
Rotate cinder-hearth Archimedes screw-pumps to lift water parcels from quench taps up to the upper cisterns—while planning around the **3rd-activation conveyor reversal** and dodging **dying charcoal drafts**.

## Core Mechanics
- **Rotate-Driven Screw-Pumps (`P1`–`P5`)**: Each screw-pump routes incoming water parcels in its currently aimed direction (`↑`, `→`, `↓`, `←`). Pointing `↑` lifts parcels up a helical column to the tier above.
- **Every 3rd Activation Reverses Adjacent Conveyors**: Rotating any screw-pump advances the 3-beat Bellows Gauge (`1 → 2 → 3⇄`). On every 3rd activation, all conveyors adjacent to that screw-pump reverse direction (`←` ↔ `→`).
- **Dying Charcoal Drafts**: Active ash-and-cinder drafts patrol catwalks and erupt from flues (Rooms II–V), forcing rapid repositioning across ladders and tiers.
- **Win / Lose**: Fill every Upper Cistern's water quota to clear the room. Losing 3 water parcels to the cinder hearth or losing all 3 Hearth Shields ends the run.

## Controls
- **Move**: `W A S D` or `Arrow Keys` (also `Click` on your tier to walk)
- **Climb Ladders**: `W / S` or `Up / Down` on ladders
- **Rotate Screw-Pump**: `E` / `Space` / `Left-Click` (Clockwise) or `Q` / `Right-Click` (Counter-Clockwise)
- **Release Next Water Parcel Early**: `F`
- **Instant Restart**: `R`
- **Mute / Unmute Audio**: `M`
- **Quick Room Select**: `1` – `5`

## Levels
1. **Room I: Two-Node Hearth** — Introduces rotating a two-node Archimedes lift with no charcoal drafts.
2. **Room II: Bellows Reversal** — 3-node multi-tier lift requiring a 3rd-activation reversal while dodging sweeping drafts.
3. **Room III: Cross-Draft Crucible** — 4-node switchback across three draft lanes using two 3-beat reversal cycles.
4. **Room IV: Twin Cistern Forge** — Split upper conduit feeding both East and West Cisterns by intentionally flipping `C3` mid-run.
5. **Room V: Grand Bellows Masterwork** — 5 interlocking screw-pumps, twin cisterns, and four relentless charcoal drafts.

## Running the Game
Open `index.html` directly in any modern browser (Chrome, Edge, Firefox). No build step or server required.
