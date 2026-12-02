(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function spawnSpecimen(state, level) {
    const cfg = HC.CONFIG;
    // Alternate/balance lanes in dual-lane Level 2 so both targets stay active
    let laneIdx = 0;
    if (level.lanes.length > 1) {
      const counts = level.lanes.map(function (_, idx) {
        return state.specimens.filter(function (sp) {
          return !sp.sorted && !sp.jammed && sp.laneIndex === idx;
        }).length;
      });
      laneIdx = counts[0] <= counts[1] ? (counts[0] === counts[1] ? Math.floor(Math.random() * 2) : 0) : 1;
    }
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

  function evaluateTolerance(apertureMm, specimenWidthMm, level) {
    const diffMm = apertureMm - specimenWidthMm;
    const absErrorMm = Math.abs(diffMm);
    const within = absErrorMm <= level.toleranceMm + 1e-6;
    const exact = absErrorMm <= (level.exactThresholdMm || 0.25) + 1e-6;
    return {
      diffMm: diffMm,
      absErrorMm: absErrorMm,
      within: within,
      exact: exact
    };
  }

  function attemptClampSort(state, cal) {
    const level = HC.LEVELS.getLevelConfig(state.levelIndex);
    const cfg = HC.CONFIG;

    let best = null;
    let bestDist = Infinity;
    state.specimens.forEach(function (sp) {
      if (sp.sorted || sp.jammed || sp.laneIndex !== cal.laneIndex) return;
      const dist = Math.abs(sp.x - cal.x);
      if (dist <= 48 && dist < bestDist) {
        best = sp;
        bestDist = dist;
      }
    });

    if (!best) return false;

    const res = evaluateTolerance(cal.targetApertureMm, best.widthMm, level);
    state.analytics.attempts += 1;
    state.analytics.totalAbsErrorMm += res.absErrorMm;

    if (res.within) {
      best.sorted = true;
      best.exitDirection = state.tide.direction;
      state.sortedCount += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;

      state.analytics.withinToleranceHits += 1;
      if (res.exact) state.analytics.exactHits += 1;
      state.analytics.sortedBySpecies[best.speciesId] =
        (state.analytics.sortedBySpecies[best.speciesId] || 0) + 1;

      const basePts = res.exact ? 180 : 110;
      const streakMult = 1 + Math.min(state.streak - 1, 6) * 0.2;
      const gained = Math.round(basePts * streakMult);
      state.score += gained;
      cal.successFlash = 0.28;

      // Reward disciplined exact measurement streaks with slight conservatory repair
      if (res.exact && state.streak % 3 === 0 && state.integrity < cfg.MAX_INTEGRITY) {
        state.integrity = Math.min(cfg.MAX_INTEGRITY, state.integrity + 4);
      }

      if (state.tutorial && state.tutorial.enabled && !state.tutorial.firstSorted) {
        state.tutorial.firstSorted = true;
        state.tutorial.message =
          "GREAT! Sort " +
          level.sporeGraceUntilSorted +
          " specimens to calibrate before spore-drift contamination begins cycling.";
      }

      if (HC.AUDIO && HC.AUDIO.playSortSuccess) {
        HC.AUDIO.playSortSuccess(res.exact, state.streak);
      }
      if (HC.PARTICLES && HC.PARTICLES.spawnSortBurst) {
        HC.PARTICLES.spawnSortBurst(cal.x, cal.y, best.color, res.exact);
      }
      if (HC.PARTICLES && HC.PARTICLES.addPopup) {
        const errTag = res.exact
          ? "EXACT (" + res.absErrorMm.toFixed(1) + "mm) +" + gained
          : "SORTED +" + gained;
        HC.PARTICLES.addPopup(
          cal.x,
          cal.y - 54,
          errTag,
          res.exact ? cfg.PALETTE.amberGold : cfg.PALETTE.emeraldGood,
          1.15
        );
      }
      return true;
    }

    // Out-of-tolerance clamp bruise
    best.jammed = true;
    best.opacity = 0.45;
    state.streak = 0;
    state.analytics.jams += 1;
    state.integrity = Math.max(0, state.integrity - cfg.BAD_TOLERANCE_INTEGRITY_LOSS);
    cal.jamFlash = 0.32;
    state.shake = { intensity: 8, duration: 0.22 };

    const sign = res.diffMm > 0 ? "+" : "";
    if (HC.AUDIO && HC.AUDIO.playJamCollision) HC.AUDIO.playJamCollision();
    if (HC.PARTICLES && HC.PARTICLES.spawnJamSparks) {
      HC.PARTICLES.spawnJamSparks(cal.x, cal.y);
    }
    if (HC.PARTICLES && HC.PARTICLES.addPopup) {
      HC.PARTICLES.addPopup(
        cal.x,
        cal.y - 54,
        "OUT OF TOL (" + sign + res.diffMm.toFixed(1) + " mm)",
        cfg.PALETTE.dangerCoral,
        1.25
      );
    }
    return false;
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
        ? (sp.exitDirection || sp.entryDirection) * level.specimenSpeedPx * 1.45
        : state.tide.direction * level.specimenSpeedPx * speedBoost * tideFactor;

      sp.vx += (targetVx - sp.vx) * Math.min(1, dt * 6);
      sp.x += sp.vx * dt;
      sp.bobPhase += dt * 3.2;
      sp.y = sp.baseY + Math.sin(sp.bobPhase) * (sp.sorted ? 1.5 : 3.5);

      if (cal) {
        const distToCal = Math.abs(sp.x - cal.x);
        sp.inLens = distToCal <= 132;

        // Check physical jaw jam collision if aperture is narrower than specimen minus tolerance
        if (!sp.sorted && !sp.jammed && distToCal <= 24) {
          sp.passedCaliper = true;
          if (cal.targetApertureMm < sp.widthMm - level.toleranceMm - 1e-6) {
            sp.jammed = true;
            sp.opacity = 0.4;
            state.streak = 0;
            state.analytics.attempts += 1;
            state.analytics.jams += 1;
            state.integrity = Math.max(0, state.integrity - cfg.JAM_INTEGRITY_LOSS);
            cal.jamFlash = 0.35;
            state.shake = { intensity: 9, duration: 0.25 };
            if (HC.AUDIO && HC.AUDIO.playJamCollision) HC.AUDIO.playJamCollision();
            if (HC.PARTICLES && HC.PARTICLES.spawnJamSparks) {
              HC.PARTICLES.spawnJamSparks(cal.x, cal.y);
            }
            if (HC.PARTICLES && HC.PARTICLES.addPopup) {
              HC.PARTICLES.addPopup(
                cal.x,
                cal.y - 54,
                "JAW JAM! (" + sp.widthMm.toFixed(1) + " mm)",
                cfg.PALETTE.dangerCoral,
                1.2
              );
            }
          }
        }

        // Missed specimen that passed through the caliper gate unsorted
        if (!sp.sorted && !sp.jammed && sp.passedCaliper && distToCal > 66) {
          sp.jammed = true;
          sp.opacity = 0.5;
          state.streak = 0;
          state.analytics.missed += 1;
          state.integrity = Math.max(0, state.integrity - cfg.MISSED_INTEGRITY_LOSS);
          if (HC.PARTICLES && HC.PARTICLES.addPopup) {
            HC.PARTICLES.addPopup(cal.x, cal.y - 46, "MISSED SPECIMEN", cfg.PALETTE.tideWarn, 1.0);
          }
        }
      }

      if (sp.sorted || sp.jammed) {
        sp.opacity = Math.max(0.2, sp.opacity - dt * 0.75);
      }

      // Clean up once specimen exits the conservatory flume
      if (sp.x < -90 || sp.x > cfg.WIDTH + 90) {
        state.specimens.splice(i, 1);
      }
    }
  }

  HC.COLLISIONS = {
    evaluateTolerance: evaluateTolerance,
    attemptClampSort: attemptClampSort,
    spawnSpecimen: spawnSpecimen,
    updateSpawner: updateSpawner,
    updateSpecimens: updateSpecimens
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.COLLISIONS;
  }
})(typeof window !== "undefined" ? window : globalThis);
