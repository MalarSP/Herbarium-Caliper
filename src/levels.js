(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  /**
   * Two distinct conservatory levels matching the 12-hour scope:
   * - Level 1: Controlled tutorial room before spore-drift begins cycling.
   * - Level 2: Complex dual-target split-lane conservatory with tighter tolerances and timing.
   */
  const LEVELS = [
    {
      index: 0,
      id: "wing_a_tutorial",
      code: "LEVEL 1",
      title: "Conservatory Wing A — Controlled Tutorial Room",
      subtitle: "Master exact caliper alignment before spore-drift contamination begins cycling.",
      isTutorial: true,
      quota: 10,
      toleranceMm: 1.0,
      exactThresholdMm: 0.25,
      tideIntervalSec: 18.0,
      tideWarningSec: 3.5,
      initialTidePhase: "flood",
      spawnIntervalSec: 3.4,
      minSpawnIntervalSec: 2.5,
      specimenSpeedPx: 92,
      maxConcurrentSpecimens: 3,
      sporeGraceUntilSorted: 3, // First 3 specimens are spore-free for tutorial alignment mastery
      sporeIntervalSec: 7.5,
      sporeSpeedPx: 120,
      sporeRadiusPx: 66,
      hideNumbersOutsideLens: false,
      lanes: [
        {
          laneIndex: 0,
          label: "CENTRAL FLUME",
          y: 356,
          height: 170,
          caliperX: 640,
          initialApertureMm: 20.0,
          speciesPool: ["fern_pinna", "maple_samara", "ginkgo_fan", "orchid_labellum", "cedar_scale"],
          targetBinRange: { minMm: 9.0, maxMm: 36.0, label: "FULL ARCHIVE (9–36 mm)" }
        }
      ]
    },
    {
      index: 1,
      id: "wing_b_split",
      code: "LEVEL 2",
      title: "Conservatory Wing B — Dual-Target Split Lanes",
      subtitle: "Tighter ±0.5 mm tolerances across split flumes under rapid tide reversals and spore plumes.",
      isTutorial: false,
      quota: 16,
      toleranceMm: 0.5,
      exactThresholdMm: 0.1,
      tideIntervalSec: 12.5,
      tideWarningSec: 3.0,
      initialTidePhase: "flood",
      spawnIntervalSec: 2.35,
      minSpawnIntervalSec: 1.65,
      specimenSpeedPx: 122,
      maxConcurrentSpecimens: 5,
      sporeGraceUntilSorted: 0, // Spore-drift cycles immediately
      sporeIntervalSec: 5.0,
      sporeSpeedPx: 155,
      sporeRadiusPx: 74,
      hideNumbersOutsideLens: true, // Educational hard-mode: measure via graduated scale until inside lens!
      lanes: [
        {
          laneIndex: 0,
          label: "UPPER FLUME · FINE",
          y: 252,
          height: 132,
          caliperX: 560,
          initialApertureMm: 15.0,
          speciesPool: ["fern_pinna", "maple_samara", "ginkgo_fan"],
          targetBinRange: { minMm: 9.5, maxMm: 26.5, label: "SLENDER / MEDIAN (9.5–26.5 mm)" }
        },
        {
          laneIndex: 1,
          label: "LOWER FLUME · BROAD",
          y: 446,
          height: 132,
          caliperX: 720,
          initialApertureMm: 28.0,
          speciesPool: ["orchid_labellum", "cedar_scale", "lotus_sepal"],
          targetBinRange: { minMm: 21.0, maxMm: 39.5, label: "MEDIAN / BROAD (21–39.5 mm)" }
        }
      ]
    }
  ];

  function getLevelConfig(index) {
    return LEVELS[index] || LEVELS[0];
  }

  HC.LEVELS = {
    LIST: LEVELS,
    COUNT: LEVELS.length,
    getLevelConfig: getLevelConfig
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.LEVELS;
  }
})(typeof window !== "undefined" ? window : globalThis);
