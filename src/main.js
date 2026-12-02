(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function setupCanvas(canvas) {
    const cfg = HC.CONFIG;
    const ctx = canvas.getContext("2d");

    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = cfg.WIDTH * dpr;
      canvas.height = cfg.HEIGHT * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    global.addEventListener("resize", resize);
    return ctx;
  }

  function clientToCanvas(canvas, clientX, clientY) {
    const cfg = HC.CONFIG;
    const rect = canvas.getBoundingClientRect();
    const scaleX = cfg.WIDTH / Math.max(1, rect.width);
    const scaleY = cfg.HEIGHT / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function startLoop() {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) return;

    const ctx = setupCanvas(canvas);
    const state = HC.STATE.createInitialState();
    HC.activeState = state;

    if (HC.INPUT && HC.INPUT.attach) {
      HC.INPUT.attach(canvas, state, function (cx, cy) {
        return clientToCanvas(canvas, cx, cy);
      });
    }

    let lastTime = performance.now();

    function frame(now) {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      state.elapsedSec += dt;
      if (state.mode === "playing") {
        updatePlaying(state, dt);
      } else if (HC.PARTICLES && HC.PARTICLES.update) {
        HC.PARTICLES.update(state, dt);
      }

      if (HC.RENDERER && HC.RENDERER.drawScene) {
        HC.RENDERER.drawScene(ctx, state);
      }

      global.requestAnimationFrame(frame);
    }

    global.requestAnimationFrame(frame);
  }

  function updatePlaying(state, dt) {
    const level = HC.LEVELS.getLevelConfig(state.levelIndex);
    state.levelElapsedSec += dt;

    if (state.shake.duration > 0) {
      state.shake.duration = Math.max(0, state.shake.duration - dt);
    }

    if (HC.TIDE && HC.TIDE.update) {
      HC.TIDE.update(state, level, dt);
    }
    if (HC.CALIPER && HC.CALIPER.update) {
      HC.CALIPER.update(state, level, dt);
    }
    if (HC.SPORES && HC.SPORES.update) {
      HC.SPORES.update(state, level, dt);
    }
    if (HC.COLLISIONS && HC.COLLISIONS.updateSpecimens) {
      HC.COLLISIONS.updateSpecimens(state, level, dt);
    }
    if (HC.PARTICLES && HC.PARTICLES.update) {
      HC.PARTICLES.update(state, dt);
    }

    evaluateWinLose(state, level);
  }

  function evaluateWinLose(state, level) {
    const cfg = HC.CONFIG;
    if (state.integrity <= 0) {
      state.integrity = 0;
      state.mode = "gameover";
      state.loseReason = "Conservatory caliper network suffered critical jaw jam damage.";
      if (HC.AUDIO && HC.AUDIO.playOutcome) HC.AUDIO.playOutcome(false);
      return;
    }
    if (state.contamination >= cfg.MAX_CONTAMINATION) {
      state.contamination = cfg.MAX_CONTAMINATION;
      state.mode = "gameover";
      state.loseReason = "Spore-drift contamination overwhelmed the botanical specimen press.";
      if (HC.AUDIO && HC.AUDIO.playOutcome) HC.AUDIO.playOutcome(false);
      return;
    }
    if (state.sortedCount >= level.quota) {
      state.totalScore += state.score;
      if (state.levelIndex + 1 >= HC.LEVELS.COUNT) {
        state.mode = "victory";
      } else {
        state.mode = "level_complete";
      }
      if (HC.AUDIO && HC.AUDIO.playOutcome) HC.AUDIO.playOutcome(true);
    }
  }

  HC.MAIN = {
    clientToCanvas: clientToCanvas,
    updatePlaying: updatePlaying,
    evaluateWinLose: evaluateWinLose
  };

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", startLoop);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.MAIN;
  }
})(typeof window !== "undefined" ? window : globalThis);
