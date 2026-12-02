(function (global) {
  "use strict";

  const HC = global.HerbariumCaliper;

  function assert(condition, message) {
    if (!condition) {
      throw new Error("ASSERTION FAILED: " + message);
    }
  }

  function runAllTests() {
    const results = [];

    function test(name, fn) {
      fn();
      results.push({ name: name, passed: true });
    }

    test("clampAperture enforces 8.0–42.0 mm bounds and 0.5 mm precision", function () {
      assert(HC.CALIPER.clampAperture(2.0) === 8.0, "Should clamp low to 8.0");
      assert(HC.CALIPER.clampAperture(55.0) === 42.0, "Should clamp high to 42.0");
      assert(HC.CALIPER.clampAperture(14.74) === 14.5, "Should round to 0.5 mm");
      assert(HC.CALIPER.clampAperture(14.76) === 15.0, "Should round up to 0.5 mm");
    });

    test("Level 1 and Level 2 tolerance rules verify exact and boundary matches", function () {
      const l1 = HC.LEVELS.getLevelConfig(0);
      const l2 = HC.LEVELS.getLevelConfig(1);

      const okL1 = HC.COLLISIONS.evaluateTolerance(21.0, 20.0, l1);
      assert(okL1.within === true, "Level 1 ±1.0 mm should pass");
      assert(okL1.exact === false, "1.0 mm error is not exact");

      const badL2 = HC.COLLISIONS.evaluateTolerance(21.0, 20.0, l2);
      assert(badL2.within === false, "Level 2 ±0.5 mm should reject 1.0 mm error");

      const exactL2 = HC.COLLISIONS.evaluateTolerance(20.0, 20.0, l2);
      assert(exactL2.within === true && exactL2.exact === true, "0.0 mm error is exact in Level 2");
    });

    test("Tide reversal flips Flood (1) to Ebb (-1) and resets timer", function () {
      const state = HC.STATE.createInitialState();
      const l1 = HC.LEVELS.getLevelConfig(0);
      HC.STATE.resetForLevel(state, l1, false);

      assert(state.tide.phase === "flood" && state.tide.direction === 1, "Starts in flood");
      HC.TIDE.update(state, l1, l1.tideIntervalSec + 0.1);
      assert(state.tide.phase === "ebb" && state.tide.direction === -1, "Flips to ebb");
      assert(state.tide.reversalCount === 1, "Counts reversal");
    });

    test("Level 1 holds spore-drift cycling until tutorial grace quota is sorted", function () {
      const state = HC.STATE.createInitialState();
      const l1 = HC.LEVELS.getLevelConfig(0);
      HC.STATE.resetForLevel(state, l1, false);

      assert(state.sporeSpawner.active === false, "Spores paused during Level 1 tutorial start");
      HC.SPORES.update(state, l1, 1.0);
      assert(state.sporeSpawner.active === false, "Still paused at 0 sorted");

      state.sortedCount = l1.sporeGraceUntilSorted;
      HC.SPORES.update(state, l1, 0.1);
      assert(state.sporeSpawner.active === true, "Spores activate after grace quota sorted");
    });

    test("Spore overlap penalizes caliper adjustment contamination", function () {
      const state = HC.STATE.createInitialState();
      const l2 = HC.LEVELS.getLevelConfig(1);
      HC.STATE.resetForLevel(state, l2, false);

      state.calipers[0].sporeExposed = true;
      const changed = HC.CALIPER.adjustActiveAperture(state, 0.5);
      assert(changed === true, "Aperture adjusted");
      assert(state.contamination === HC.CONFIG.SPORE_ADJUST_CONTAMINATION, "Spore exposure penalty applied");
      assert(state.analytics.sporeIncidents === 1, "Incident logged");
    });

    test("Clamp sorting increments quota, score, and evaluates level completion", function () {
      const state = HC.STATE.createInitialState();
      const l1 = HC.LEVELS.getLevelConfig(0);
      HC.STATE.resetForLevel(state, l1, false);

      const cal = state.calipers[0];
      cal.targetApertureMm = 20.0;
      state.specimens.push({
        id: 1,
        laneIndex: 0,
        x: cal.x + 4,
        y: cal.y,
        baseY: cal.y,
        vx: 90,
        speciesId: "ginkgo_fan",
        widthMm: 20.0,
        sorted: false,
        jammed: false,
        entryDirection: 1
      });

      const ok = HC.COLLISIONS.attemptClampSort(state, cal);
      assert(ok === true, "Specimen should sort cleanly");
      assert(state.sortedCount === 1, "Sorted count incremented");
      assert(state.analytics.exactHits === 1, "Exact hit recorded");

      state.sortedCount = l1.quota;
      HC.MAIN.evaluateWinLose(state, l1);
      assert(state.mode === "level_complete", "Level 1 transitions to level_complete");

      const report = HC.STATE.computeAccuracyReport(state);
      assert(report.grade === "S", "100% exact & 0 spore hits earns Grade S");
    });

    test("Critical jaw jam integrity loss or 100% contamination triggers gameover", function () {
      const state = HC.STATE.createInitialState();
      const l1 = HC.LEVELS.getLevelConfig(0);
      HC.STATE.resetForLevel(state, l1, false);

      state.integrity = 0;
      HC.MAIN.evaluateWinLose(state, l1);
      assert(state.mode === "gameover", "0% integrity triggers gameover");

      HC.STATE.resetForLevel(state, l1, false);
      state.contamination = 100;
      HC.MAIN.evaluateWinLose(state, l1);
      assert(state.mode === "gameover", "100% contamination triggers gameover");
    });

    test("Starting a level shows briefing popup and Space/primary action begins playing", function () {
      const state = HC.STATE.createInitialState();
      HC.STATE.resetForLevel(state, HC.LEVELS.getLevelConfig(0), false, { showBriefing: true });
      assert(state.mode === "briefing", "Level start opens briefing popup");
      HC.INPUT.handlePrimaryAction(state);
      assert(state.mode === "playing", "Primary action dismisses briefing popup into playing");
    });

    return results;
  }

  HC.TESTS = { runAllTests: runAllTests };
})(typeof window !== "undefined" ? window : globalThis);
