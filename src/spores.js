(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function spawnSporeCloud(state, level) {
    const cfg = HC.CONFIG;
    const laneIdx = Math.floor(Math.random() * level.lanes.length);
    const lane = level.lanes[laneIdx];
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? -level.sporeRadiusPx - 20 : cfg.WIDTH + level.sporeRadiusPx + 20;
    const vx = (fromLeft ? 1 : -1) * level.sporeSpeedPx;

    const spores = [];
    for (let i = 0; i < 18; i++) {
      spores.push({
        angle: (i / 18) * Math.PI * 2,
        dist: (0.2 + Math.random() * 0.78) * level.sporeRadiusPx,
        size: 2.5 + Math.random() * 4.5,
        speed: 0.6 + Math.random() * 1.4
      });
    }

    state.spores.push({
      id: state.sporeSpawner.nextId++,
      laneIndex: laneIdx,
      x: x,
      y: lane.y,
      baseY: lane.y,
      vx: vx,
      radius: level.sporeRadiusPx,
      phase: Math.random() * Math.PI * 2,
      motes: spores
    });
  }

  function update(state, level, dt) {
    // Level 1 Tutorial Gate: hold spore-drift cycling until initial alignment mastery
    if (!state.sporeSpawner.active) {
      if (state.sortedCount >= (level.sporeGraceUntilSorted || 0)) {
        state.sporeSpawner.active = true;
        state.sporeSpawner.cooldownSec = 1.6;
        if (state.tutorial && state.tutorial.enabled && !state.tutorial.sporeCycleAnnounced) {
          state.tutorial.sporeCycleAnnounced = true;
          state.tutorial.message =
            "SPORE-DRIFT CYCLING ACTIVE! Pre-align jaws before violet clouds cross a caliper — do NOT adjust or clamp inside spores!";
        }
      }
    }

    if (state.sporeSpawner.active) {
      state.sporeSpawner.cooldownSec -= dt;
      if (state.sporeSpawner.cooldownSec <= 0) {
        spawnSporeCloud(state, level);
        state.sporeSpawner.cooldownSec = level.sporeIntervalSec * (0.85 + Math.random() * 0.3);
      }
    }

    // Reset exposure flags before evaluating cloud overlaps
    state.calipers.forEach(function (cal) {
      cal.sporeExposed = false;
    });

    const cfg = HC.CONFIG;
    for (let i = state.spores.length - 1; i >= 0; i--) {
      const cloud = state.spores[i];
      cloud.x += cloud.vx * dt;
      cloud.phase += dt * 2.4;
      cloud.y = cloud.baseY + Math.sin(cloud.phase) * 14;

      // Check overlap with caliper on same lane
      const cal = state.calipers[cloud.laneIndex];
      if (cal) {
        const dx = cloud.x - cal.x;
        const dy = cloud.y - cal.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= cloud.radius + 34) {
          cal.sporeExposed = true;
          state.contamination = Math.min(
            cfg.MAX_CONTAMINATION,
            state.contamination + cfg.SPORE_DRIFT_PASSIVE_CONTAMINATION_PER_SEC * 0.25 * dt
          );
        }
      }

      if (cloud.x < -cloud.radius - 80 || cloud.x > cfg.WIDTH + cloud.radius + 80) {
        state.spores.splice(i, 1);
      }
    }
  }

  HC.SPORES = {
    spawnSporeCloud: spawnSporeCloud,
    update: update
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.SPORES;
  }
})(typeof window !== "undefined" ? window : globalThis);
