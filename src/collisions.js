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
