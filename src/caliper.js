(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function clampAperture(mm) {
    const cfg = HC.CONFIG;
    const clamped = Math.max(cfg.MIN_APERTURE_MM, Math.min(cfg.MAX_APERTURE_MM, mm));
    return Math.round(clamped * 2) / 2;
  }

  function adjustActiveAperture(state, deltaMm) {
    if (state.mode !== "playing") return false;
    const cal = state.calipers[state.activeLaneIndex];
    if (!cal) return false;

    const next = clampAperture(cal.targetApertureMm + deltaMm);
    if (next === cal.targetApertureMm) return false;

    cal.targetApertureMm = next;

    if (HC.AUDIO && HC.AUDIO.playCaliperTick) {
      HC.AUDIO.playCaliperTick(next);
    }

    // Spore-drift hazard: adjusting jaws while spore cloud overlaps contaminates the press!
    if (cal.sporeExposed && cal.sporePenaltyCooldown <= 0) {
      applySporeExposurePenalty(state, cal, HC.CONFIG.SPORE_ADJUST_CONTAMINATION, "SPORE EXPOSURE (ADJUST)!");
    }

    return true;
  }

  function setApertureDirect(state, laneIndex, nextMm) {
    if (state.mode !== "playing") return false;
    const cal = state.calipers[laneIndex];
    if (!cal) return false;
    const clamped = clampAperture(nextMm);
    if (clamped === cal.targetApertureMm) return false;

    cal.targetApertureMm = clamped;
    if (cal.sporeExposed && cal.sporePenaltyCooldown <= 0) {
      applySporeExposurePenalty(state, cal, HC.CONFIG.SPORE_ADJUST_CONTAMINATION, "SPORE EXPOSURE (ADJUST)!");
    }
    return true;
  }

  function triggerClamp(state, laneIndex) {
    if (state.mode !== "playing") return false;
    const idx = typeof laneIndex === "number" ? laneIndex : state.activeLaneIndex;
    const cal = state.calipers[idx];
    if (!cal || cal.clampCooldown > 0 || cal.clamping) return false;

    cal.clamping = true;
    cal.clampTimer = HC.CONFIG.CLAMP_DURATION_SEC;
    cal.clampCooldown = HC.CONFIG.CLAMP_DURATION_SEC + HC.CONFIG.CLAMP_COOLDOWN_SEC;

    if (cal.sporeExposed) {
      applySporeExposurePenalty(state, cal, HC.CONFIG.SPORE_CLAMP_CONTAMINATION, "SPORE CONTAMINATED CLAMP!");
    }

    // Immediate collision/sort check when clamping
    if (HC.COLLISIONS && HC.COLLISIONS.attemptClampSort) {
      HC.COLLISIONS.attemptClampSort(state, cal);
    }

    return true;
  }

  function applySporeExposurePenalty(state, cal, amount, label) {
    state.contamination = Math.min(HC.CONFIG.MAX_CONTAMINATION, state.contamination + amount);
    state.analytics.sporeIncidents += 1;
    state.streak = 0;
    cal.sporePenaltyCooldown = 0.75;
    state.shake = { intensity: 7, duration: 0.2 };

    if (HC.AUDIO && HC.AUDIO.playSporeWarning) {
      HC.AUDIO.playSporeWarning();
    }
    if (HC.PARTICLES && HC.PARTICLES.addPopup) {
      HC.PARTICLES.addPopup(cal.x, cal.y - 68, label + " +" + amount + "%", HC.CONFIG.PALETTE.sporeGlow, 1.15);
    }
  }

  function update(state, level, dt) {
    state.calipers.forEach(function (cal) {
      // Smoothly interpolate visual aperture toward targetApertureMm
      const diff = cal.targetApertureMm - cal.apertureMm;
      cal.apertureMm += diff * Math.min(1, dt * 22);
      if (Math.abs(cal.targetApertureMm - cal.apertureMm) < 0.02) {
        cal.apertureMm = cal.targetApertureMm;
      }

      if (cal.clampTimer > 0) {
        cal.clampTimer = Math.max(0, cal.clampTimer - dt);
        if (cal.clampTimer === 0) cal.clamping = false;
      }
      if (cal.clampCooldown > 0) {
        cal.clampCooldown = Math.max(0, cal.clampCooldown - dt);
      }
      if (cal.jamFlash > 0) cal.jamFlash = Math.max(0, cal.jamFlash - dt);
      if (cal.successFlash > 0) cal.successFlash = Math.max(0, cal.successFlash - dt);
      if (cal.sporePenaltyCooldown > 0) {
        cal.sporePenaltyCooldown = Math.max(0, cal.sporePenaltyCooldown - dt);
      }
    });
  }

  HC.CALIPER = {
    clampAperture: clampAperture,
    adjustActiveAperture: adjustActiveAperture,
    setApertureDirect: setApertureDirect,
    triggerClamp: triggerClamp,
    update: update
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.CALIPER;
  }
})(typeof window !== "undefined" ? window : globalThis);
