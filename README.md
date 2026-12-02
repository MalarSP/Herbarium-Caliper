# Herbarium Caliper

**Genre:** Educational (Precision Measurement & Tolerance Timing)  
**Difficulty:** Hard  
**Core Mechanic:** Pressed-flora caliper (adjust-driven educational)

## Overview
Control pressed-flora caliper networks within botanical glass conservatories to sort incoming parts by exact millimeter tolerances (`±1.0 mm` in Level 1, `±0.5 mm` in Level 2) as **Flood (`L → R`)** and **Ebb (`R → L`)** tide currents reverse direction, timing every caliper adjustment around cycling **spore-drift contamination** plumes.

## Levels
- **Level 1 — Conservatory Wing A (Controlled Tutorial Room):** Single central flume with staged tutorial prompts, exact readout tags, and a 3-specimen grace calibration window before spore-drift contamination begins cycling. Quota: `10` specimens (`±1.0 mm` tolerance, `18.0s` tide cycle).
- **Level 2 — Conservatory Wing B (Dual-Target Split Lanes):** Split Upper (`9.5–26.5 mm`) and Lower (`21.0–39.5 mm`) glass flumes with optical lens-only exact millimeter reveal, tighter `±0.5 mm` tolerances, `12.5s` tide reversals, and immediate cycling spore-drift clouds. Quota: `16` specimens.

## Controls
- **W / S** or **↑ / ↓**: Fine-adjust active caliper jaw aperture (`±0.5 mm`)
- **Shift + W / S** or **Shift + ↑ / ↓**: Coarse-adjust aperture (`±2.0 mm`)
- **Mouse Wheel / Drag Caliper Jaw**: Direct aperture adjustment
- **Space** or **Left Click (Caliper / Clamp Button)**: Clamp & sort specimen within tolerance
- **1 / 2** or **Tab** or **Click Lane**: Switch active caliper lane (Level 2)
- **R**: Instant restart
- **M**: Mute / unmute procedural Web Audio synthesizer

## Architecture (`16` JS Modules)
- `src/config.js` — Virtual `1280×720` canvas constants, millimeter scaling (`3.6 px/mm`), tolerances, palette
- `src/specimens.js` — Botanical species catalog (`Adiantum`, `Acer`, `Ginkgo`, `Paphiopedilum`, `Cedrus`, `Nelumbo`)
- `src/levels.js` — Level 1 & Level 2 rules, lane geometry, tide/spore intervals
- `src/state.js` — Custom state container, reset helpers, and educational accuracy grading (`S`–`D`)
- `src/audio.js` — Procedural Web Audio synthesizer (brass ticks, chimes, tide/spore/jam cues)
- `src/tide.js` — Ebb/Flood tide state machine, flow chevrons, dual-target archive gates
- `src/caliper.js` — Jaw physics, clamp cooldowns, graduated vernier scale, spore-exposure penalties
- `src/spores.js` — Spore-drift trajectories, overlap detection, pulsing plumes
- `src/collisions.js` — Specimen spawner, tidal drift, AABB jaw jams, clamp tolerance sorting
- `src/particles.js` — Water ripples, brass sparks, leaf-press bursts, floating diagnostic popups
- `src/floraRenderer.js` — Procedural pressed-flora botanical sprites & millimeter tags
- `src/renderer.js` — Victorian glass conservatory arches, rafters, ambient ferns, frame pipeline
- `src/hud.js` — Top metrics bar, tide dial, bottom interactive vernier bar, specimen field card
- `src/overlays.js` — Title briefing, Level Complete, Conservatory Victory, and Breach overlays
- `src/input.js` — Keyboard, mouse wheel, drag-to-adjust, and clickable HUD/overlay dispatch
- `src/main.js` — DPI-aware `requestAnimationFrame` loop and win/lose evaluation

## Running & Verification
- Open [index.html](index.html) directly in a modern browser, or serve locally via `py -m http.server 8765`.
- Open [tests/test-suite.html](tests/test-suite.html) in a browser to run the 7 simulation unit tests.
- Run `py tests/verify.py` (while serving on port `8765`) for static script, delimiter, and HTTP checks.

## Release Checklist
- [x] Single-screen 2D HTML5 Canvas/JS scene (`1280×720` scaled)
- [x] Two distinct playable levels (Tutorial Room & Split-Lane Dual-Target Conservatory)
- [x] Keyboard & mouse input, clear win/lose states, and instant restart (`R`)
- [x] Built across 20 structured phases and 40 git commits
