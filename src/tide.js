(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  /**
   * Updates the Ebb / Flood tide interval timer and triggers reversals.
   */
  function update(state, level, dt) {
    const tide = state.tide;
    tide.timerSec -= dt;
    tide.reversing = tide.timerSec <= tide.warningSec && tide.timerSec > 0;

    // Smooth visual flow scroll even during slack tide slowdown
    const speedFactor = tide.reversing ? 0.45 : 1.0;
    tide.flowOffset = (tide.flowOffset + tide.direction * speedFactor * 88 * dt) % 80;

    if (tide.timerSec <= 0) {
      reverseTide(state, level);
    }
  }

  function reverseTide(state, level) {
    const tide = state.tide;
    tide.phase = tide.phase === "flood" ? "ebb" : "flood";
    tide.direction = tide.phase === "flood" ? 1 : -1;
    tide.timerSec = level.tideIntervalSec;
    tide.reversing = false;
    tide.reversalCount += 1;

    if (state.tutorial && state.tutorial.enabled && !state.tutorial.firstReversalSeen) {
      state.tutorial.firstReversalSeen = true;
      state.tutorial.message =
        "TIDE REVERSED (" +
        tide.phase.toUpperCase() +
        ")! Specimens now flow from the " +
        (tide.phase === "ebb" ? "RIGHT" : "LEFT") +
        " side.";
    }

    if (HC.AUDIO && HC.AUDIO.playTideReversal) {
      HC.AUDIO.playTideReversal(tide.phase);
    }

    if (HC.PARTICLES && HC.PARTICLES.addPopup) {
      HC.PARTICLES.addPopup(
        HC.CONFIG.WIDTH / 2,
        134,
        tide.phase === "flood" ? "FLOOD TIDE ->" : "<- EBB TIDE",
        tide.phase === "flood" ? HC.CONFIG.PALETTE.tideFlood : HC.CONFIG.PALETTE.tideEbb,
        1.4
      );
    }
  }

  HC.TIDE = {
    update: update,
    reverseTide: reverseTide
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.TIDE;
  }
})(typeof window !== "undefined" ? window : globalThis);
