(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function startLevel(state, levelIndex, preserveTotalScore, skipBriefing) {
    const level = HC.LEVELS.getLevelConfig(levelIndex);
    HC.STATE.resetForLevel(state, level, preserveTotalScore, { showBriefing: !skipBriefing });
    if (HC.AUDIO && HC.AUDIO.ensureContext) HC.AUDIO.ensureContext();
  }

  function handlePrimaryAction(state) {
    if (state.mode === "title") {
      startLevel(state, 0, false, false);
    } else if (state.mode === "briefing") {
      state.mode = "playing";
      if (HC.AUDIO && HC.AUDIO.ensureContext) HC.AUDIO.ensureContext();
    } else if (state.mode === "level_complete") {
      startLevel(state, state.levelIndex + 1, true, false);
    } else if (state.mode === "victory") {
      startLevel(state, 0, false, false);
    } else if (state.mode === "gameover") {
      startLevel(state, state.levelIndex, state.levelIndex > 0, true);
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
          startLevel(
            state,
            state.mode === "victory" ? 0 : state.levelIndex,
            state.mode !== "victory" && state.levelIndex > 0,
            true
          );
        }
        return;
      }

      if (key === "h" || key === "H" || key === "?") {
        if (state.mode === "playing") {
          state.mode = "briefing";
        } else if (state.mode === "briefing") {
          state.mode = "playing";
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

    function findCaliperAt(pt) {
      for (let i = 0; i < state.calipers.length; i++) {
        const cal = state.calipers[i];
        if (
          Math.abs(pt.x - cal.x) <= 58 &&
          Math.abs(pt.y - cal.y) <= cal.laneHeight / 2
        ) {
          return i;
        }
      }
      return -1;
    }

    function findHitButton(pt) {
      const buttons = HC.INPUT._buttons || [];
      for (let i = 0; i < buttons.length; i++) {
        const b = buttons[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          return b;
        }
      }
      return null;
    }

    canvas.addEventListener(
      "wheel",
      function (e) {
        if (state.mode !== "playing") return;
        e.preventDefault();
        const cfg = HC.CONFIG;
        const step = e.shiftKey ? cfg.COARSE_STEP_MM : cfg.FINE_STEP_MM;
        const dir = e.deltaY < 0 ? 1 : -1;
        HC.CALIPER.adjustActiveAperture(state, dir * step);
      },
      { passive: false }
    );

    canvas.addEventListener("mousemove", function (e) {
      const pt = mapCoords(e.clientX, e.clientY);
      state.ui.hoveredCaliperIndex = state.mode === "playing" ? findCaliperAt(pt) : -1;

      if (state.mode === "playing" && state.ui.draggingCaliperIndex >= 0) {
        const dy = state.ui.dragStartY - pt.y;
        if (Math.abs(dy) > 5) {
          state.ui.didDrag = true;
          const deltaMm = dy / 3.2;
          HC.CALIPER.setApertureDirect(
            state,
            state.ui.draggingCaliperIndex,
            state.ui.dragStartApertureMm + deltaMm
          );
        }
      }
    });

    canvas.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      canvas.focus();
      const pt = mapCoords(e.clientX, e.clientY);

      const hitBtn = findHitButton(pt);
      if (hitBtn && typeof hitBtn.onClick === "function") {
        hitBtn.onClick();
        return;
      }

      if (state.mode !== "playing") return;

      const calIdx = findCaliperAt(pt);
      if (calIdx >= 0) {
        HC.CALIPER.selectLane(state, calIdx);
        state.ui.draggingCaliperIndex = calIdx;
        state.ui.dragStartY = pt.y;
        state.ui.dragStartApertureMm = state.calipers[calIdx].targetApertureMm;
        state.ui.didDrag = false;
      } else {
        // Click inside a lane to focus that lane
        const level = HC.LEVELS.getLevelConfig(state.levelIndex);
        level.lanes.forEach(function (lane, idx) {
          if (Math.abs(pt.y - lane.y) <= lane.height / 2) {
            HC.CALIPER.selectLane(state, idx);
          }
        });
      }
    });

    global.addEventListener("mouseup", function () {
      if (state.mode === "playing" && state.ui.draggingCaliperIndex >= 0) {
        const idx = state.ui.draggingCaliperIndex;
        if (!state.ui.didDrag) {
          HC.CALIPER.triggerClamp(state, idx);
        }
        state.ui.draggingCaliperIndex = -1;
        state.ui.didDrag = false;
      }
    });
  }

  function registerButtons(list) {
    HC.INPUT._buttons = list || [];
  }

  HC.INPUT = {
    startLevel: startLevel,
    handlePrimaryAction: handlePrimaryAction,
    registerButtons: registerButtons,
    attach: attach,
    _buttons: []
  };
})(typeof window !== "undefined" ? window : globalThis);
