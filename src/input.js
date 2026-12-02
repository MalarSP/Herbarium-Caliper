(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function startLevel(state, levelIndex, preserveTotalScore) {
    const level = HC.LEVELS.getLevelConfig(levelIndex);
    HC.STATE.resetForLevel(state, level, preserveTotalScore);
    if (HC.AUDIO && HC.AUDIO.ensureContext) HC.AUDIO.ensureContext();
  }

  function handlePrimaryAction(state) {
    if (state.mode === "title") {
      startLevel(state, 0, false);
    } else if (state.mode === "level_complete") {
      startLevel(state, state.levelIndex + 1, true);
    } else if (state.mode === "victory") {
      startLevel(state, 0, false);
    } else if (state.mode === "gameover") {
      startLevel(state, state.levelIndex, state.levelIndex > 0);
    } else if (state.mode === "playing") {
      HC.CALIPER.triggerClamp(state, state.activeLaneIndex);
    }
  }

  function attach(canvas, state, mapCoords) {
    global.addEventListener("keydown", function (e) {
      const key = e.key;
      const cfg = HC.CONFIG;
      const step = e.shiftKey ? cfg.COARSE_STEP_MM : cfg.FINE_STEP_MM;

      if (["ArrowUp", "ArrowDown", " ", "Tab"].includes(key)) {
        e.preventDefault();
      }

      if (key === "m" || key === "M") {
        state.ui.muted = !state.ui.muted;
        if (HC.AUDIO && HC.AUDIO.setMuted) HC.AUDIO.setMuted(state.ui.muted);
        return;
      }

      if (key === "r" || key === "R") {
        if (state.mode !== "title") {
          startLevel(state, state.mode === "victory" ? 0 : state.levelIndex, state.mode !== "victory" && state.levelIndex > 0);
        }
        return;
      }

      if (key === "Enter") {
        handlePrimaryAction(state);
        return;
      }

      if (key === " ") {
        handlePrimaryAction(state);
        return;
      }

      if (state.mode !== "playing") return;

      if (key === "w" || key === "W" || key === "ArrowUp") {
        HC.CALIPER.adjustActiveAperture(state, step);
      } else if (key === "s" || key === "S" || key === "ArrowDown") {
        HC.CALIPER.adjustActiveAperture(state, -step);
      } else if (key === "1") {
        HC.CALIPER.selectLane(state, 0);
      } else if (key === "2") {
        HC.CALIPER.selectLane(state, 1);
      } else if (key === "Tab") {
        HC.CALIPER.cycleLane(state);
      }
    });

    HC.INPUT._mapCoords = mapCoords;
    HC.INPUT._canvas = canvas;
  }

  HC.INPUT = {
    startLevel: startLevel,
    handlePrimaryAction: handlePrimaryAction,
    attach: attach
  };
})(typeof window !== "undefined" ? window : globalThis);
