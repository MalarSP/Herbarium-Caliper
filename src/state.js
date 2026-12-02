(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function createCaliperState(laneConfig, initialApertureMm) {
    return {
      laneIndex: laneConfig.laneIndex,
      label: laneConfig.label,
      x: laneConfig.caliperX,
      y: laneConfig.y,
      laneHeight: laneConfig.height,
      apertureMm: initialApertureMm,
      targetApertureMm: initialApertureMm,
      clampTimer: 0,
      clampCooldown: 0,
      clamping: false,
      jamFlash: 0,
      successFlash: 0,
      sporeExposed: false,
      sporePenaltyCooldown: 0,
      targetBinRange: laneConfig.targetBinRange || null
    };
  }

  function createInitialState() {
    const cfg = HC.CONFIG;
    return {
      mode: "title", // 'title' | 'playing' | 'level_complete' | 'victory' | 'gameover'
      levelIndex: 0,
      elapsedSec: 0,
      levelElapsedSec: 0,
      score: 0,
      totalScore: 0,
      sortedCount: 0,
      quota: 10,
      streak: 0,
      bestStreak: 0,
      integrity: cfg.MAX_INTEGRITY,
      contamination: 0,
      loseReason: "",

      activeLaneIndex: 0,
      calipers: [],
      specimens: [],
      spores: [],
      particles: [],
      popups: [],

      tide: {
        phase: "flood", // 'flood' | 'ebb'
        direction: 1,   // +1 = left->right (flood), -1 = right->left (ebb)
        timerSec: 0,
        intervalSec: 18,
        warningSec: 3.2,
        reversing: false,
        reversalCount: 0,
        flowOffset: 0
      },

      spawner: {
        cooldownSec: 1.5,
        nextId: 1
      },

      sporeSpawner: {
        active: false,
        cooldownSec: 4.0,
        nextId: 1
      },

      tutorial: {
        enabled: true,
        stage: 0,
        message: "",
        firstSorted: false,
        firstReversalSeen: false,
        sporeCycleAnnounced: false
      },

      analytics: {
        attempts: 0,
        exactHits: 0,
        withinToleranceHits: 0,
        jams: 0,
        missed: 0,
        sporeIncidents: 0,
        totalAbsErrorMm: 0,
        sortedBySpecies: {}
      },

      shake: {
        intensity: 0,
        duration: 0
      },

      ui: {
        hoveredCaliperIndex: -1,
        draggingCaliperIndex: -1,
        dragStartY: 0,
        dragStartApertureMm: 20,
        muted: false
      }
    };
  }

  function resetForLevel(state, levelConfig, preserveTotalScore, options) {
    const cfg = HC.CONFIG;
    const opts = options || {};
    if (!preserveTotalScore) {
      state.totalScore = 0;
    }
    state.mode = opts.showBriefing ? "briefing" : "playing";
    state.levelIndex = levelConfig.index;
    state.levelElapsedSec = 0;
    state.score = 0;
    state.sortedCount = 0;
    state.quota = levelConfig.quota;
    state.streak = 0;
    state.integrity = cfg.MAX_INTEGRITY;
    state.contamination = 0;
    state.loseReason = "";

    state.activeLaneIndex = 0;
    state.calipers = levelConfig.lanes.map(function (lane) {
      return createCaliperState(lane, lane.initialApertureMm);
    });
    state.specimens = [];
    state.spores = [];
    state.particles = [];
    state.popups = [];

    state.tide = {
      phase: levelConfig.initialTidePhase || "flood",
      direction: (levelConfig.initialTidePhase || "flood") === "flood" ? 1 : -1,
      timerSec: levelConfig.tideIntervalSec,
      intervalSec: levelConfig.tideIntervalSec,
      warningSec: levelConfig.tideWarningSec,
      reversing: false,
      reversalCount: 0,
      flowOffset: 0
    };

    state.spawner = {
      cooldownSec: 1.1,
      nextId: 1
    };

    state.sporeSpawner = {
      active: !levelConfig.sporeGraceUntilSorted,
      cooldownSec: levelConfig.sporeGraceUntilSorted ? 2.5 : levelConfig.sporeIntervalSec,
      nextId: 1
    };

    state.tutorial = {
      enabled: !!levelConfig.isTutorial,
      stage: 0,
      message: levelConfig.isTutorial
        ? "TUTORIAL: Align brass caliper jaws (W/S or Wheel) to specimen mm width, then press SPACE or Click to clamp."
        : "",
      firstSorted: false,
      firstReversalSeen: false,
      sporeCycleAnnounced: false
    };

    state.analytics = {
      attempts: 0,
      exactHits: 0,
      withinToleranceHits: 0,
      jams: 0,
      missed: 0,
      sporeIncidents: 0,
      totalAbsErrorMm: 0,
      sortedBySpecies: {}
    };

    state.shake = { intensity: 0, duration: 0 };
  }

  function computeAccuracyReport(state) {
    const a = state.analytics;
    const attempts = Math.max(0, a.attempts);
    const meanErrorMm = attempts > 0 ? a.totalAbsErrorMm / attempts : 0;
    const exactRatePct = attempts > 0 ? (a.exactHits / attempts) * 100 : 0;
    const passRatePct = attempts > 0 ? (a.withinToleranceHits / attempts) * 100 : 0;

    let grade = "C";
    if (attempts === 0) {
      grade = "—";
    } else if (passRatePct >= 92 && exactRatePct >= 45 && a.sporeIncidents === 0) {
      grade = "S";
    } else if (passRatePct >= 82 && a.sporeIncidents <= 1) {
      grade = "A";
    } else if (passRatePct >= 68) {
      grade = "B";
    } else if (passRatePct < 50) {
      grade = "D";
    }

    return {
      attempts: attempts,
      meanErrorMm: meanErrorMm,
      exactRatePct: exactRatePct,
      passRatePct: passRatePct,
      jams: a.jams,
      missed: a.missed,
      sporeIncidents: a.sporeIncidents,
      grade: grade
    };
  }

  HC.STATE = {
    createInitialState: createInitialState,
    createCaliperState: createCaliperState,
    resetForLevel: resetForLevel,
    computeAccuracyReport: computeAccuracyReport
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.STATE;
  }
})(typeof window !== "undefined" ? window : globalThis);
