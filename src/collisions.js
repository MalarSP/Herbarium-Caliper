(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function spawnSpecimen(state, level) {
    const cfg = HC.CONFIG;
    const laneIdx = Math.floor(Math.random() * level.lanes.length);
    const lane = level.lanes[laneIdx];

    // Prevent spawning right on top of an existing specimen near the entry gate
    const isFlood = state.tide.phase === "flood";
    const entryX = isFlood ? -42 : cfg.WIDTH + 42;
    const crowded = state.specimens.some(function (sp) {
      return sp.laneIndex === laneIdx && Math.abs(sp.x - entryX) < 155;
    });
    if (crowded) return null;

    const specData = HC.SPECIMENS.createSpecimenData({ poolIds: lane.speciesPool });
    const progress = Math.min(1, state.sortedCount / Math.max(1, level.quota));
    const speedBoost = 1 + progress * 0.25;

    const specimen = {
      id: state.spawner.nextId++,
      laneIndex: laneIdx,
      x: entryX,
      y: lane.y,
      baseY: lane.y,
      vx: state.tide.direction * level.specimenSpeedPx * speedBoost,
      bobPhase: Math.random() * Math.PI * 2,
      speciesId: specData.speciesId,
      name: specData.name,
      latin: specData.latin,
      shape: specData.shape,
      classTag: specData.classTag,
      widthMm: specData.widthMm,
      lengthMm: specData.lengthMm,
      color: specData.color,
      veinColor: specData.veinColor,
      note: specData.note,
      sorted: false,
      jammed: false,
      passedCaliper: false,
      entryDirection: state.tide.direction,
      inLens: false,
      opacity: 1
    };

    state.specimens.push(specimen);
    return specimen;
  }

  function updateSpawner(state, level, dt) {
    if (state.specimens.length >= level.maxConcurrentSpecimens) return;

    state.spawner.cooldownSec -= dt;
    if (state.spawner.cooldownSec <= 0) {
      spawnSpecimen(state, level);
      const progress = Math.min(1, state.sortedCount / Math.max(1, level.quota));
      const interval =
        level.spawnIntervalSec -
        (level.spawnIntervalSec - level.minSpawnIntervalSec) * progress;
      state.spawner.cooldownSec = interval * (0.85 + Math.random() * 0.3);
    }
  }

  function updateSpecimens(state, level, dt) {
    updateSpawner(state, level, dt);

    const cfg = HC.CONFIG;
    const progress = Math.min(1, state.sortedCount / Math.max(1, level.quota));
    const speedBoost = 1 + progress * 0.25;
    const tideFactor = state.tide.reversing ? 0.55 : 1.0;

    for (let i = state.specimens.length - 1; i >= 0; i--) {
      const sp = state.specimens[i];
      const cal = state.calipers[sp.laneIndex];

      // Sorted specimens glide swiftly toward their exit archive; unsorted ride the live tide
      const targetVx = sp.sorted
        ? sp.entryDirection * level.specimenSpeedPx * 1.45
        : state.tide.direction * level.specimenSpeedPx * speedBoost * tideFactor;

      sp.vx += (targetVx - sp.vx) * Math.min(1, dt * 6);
      sp.x += sp.vx * dt;
      sp.bobPhase += dt * 3.2;
      sp.y = sp.baseY + Math.sin(sp.bobPhase) * (sp.sorted ? 1.5 : 3.5);

      if (cal) {
        sp.inLens = Math.abs(sp.x - cal.x) <= 132;
      }

      if (sp.sorted) {
        sp.opacity = Math.max(0.25, sp.opacity - dt * 0.7);
      }

      // Clean up once specimen exits the conservatory flume
      if (sp.x < -90 || sp.x > cfg.WIDTH + 90) {
        state.specimens.splice(i, 1);
      }
    }
  }

  HC.COLLISIONS = {
    spawnSpecimen: spawnSpecimen,
    updateSpawner: updateSpawner,
    updateSpecimens: updateSpecimens
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.COLLISIONS;
  }
})(typeof window !== "undefined" ? window : globalThis);
