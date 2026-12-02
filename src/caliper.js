(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function selectLane(state, laneIndex) {
    if (state.mode !== "playing") return false;
    if (laneIndex < 0 || laneIndex >= state.calipers.length) return false;
    if (state.activeLaneIndex === laneIndex) return false;
    state.activeLaneIndex = laneIndex;
    if (HC.AUDIO && HC.AUDIO.playTone) {
      HC.AUDIO.playTone(laneIndex === 0 ? 640 : 480, 0.06, "sine", 0.05, laneIndex === 0 ? 740 : 410);
    }
    return true;
  }

  function cycleLane(state) {
    if (!state.calipers.length) return false;
    const nextIdx = (state.activeLaneIndex + 1) % state.calipers.length;
    return selectLane(state, nextIdx);
  }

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

  function drawCalipers(ctx, state, level) {
    const cfg = HC.CONFIG;
    const pal = cfg.PALETTE;

    state.calipers.forEach(function (cal, idx) {
      const isActive = idx === state.activeLaneIndex;
      const isHovered = idx === state.ui.hoveredCaliperIndex;
      const halfSpanPx = (cal.apertureMm * cfg.MM_TO_PX) / 2;
      const clampSqueeze = cal.clamping ? Math.sin((cal.clampTimer / cfg.CLAMP_DURATION_SEC) * Math.PI) * 5 : 0;
      const jawGapHalf = Math.max(4, halfSpanPx - clampSqueeze);
      const tolPx = level.toleranceMm * cfg.MM_TO_PX;

      ctx.save();
      ctx.translate(cal.x, cal.y);

      // Spore danger aura on caliper housing
      if (cal.sporeExposed) {
        ctx.fillStyle = "rgba(197, 123, 255, " + (0.16 + Math.sin(state.elapsedSec * 9) * 0.08) + ")";
        ctx.beginPath();
        ctx.arc(0, 0, 74, 0, Math.PI * 2);
        ctx.fill();
      }

      // Detect if an unsorted specimen is currently inside the ±48px clamp gate
      const specimenInGate = state.specimens.some(function (sp) {
        return !sp.sorted && !sp.jammed && sp.laneIndex === cal.laneIndex && Math.abs(sp.x - cal.x) <= 48;
      });

      // Active selection & clamp-zone bracket
      if (isActive || isHovered || specimenInGate) {
        ctx.strokeStyle = cal.sporeExposed
          ? pal.sporeGlow
          : specimenInGate
            ? pal.amberGold
            : isActive
              ? pal.tideFlood
              : "rgba(240, 201, 125, 0.5)";
        ctx.lineWidth = specimenInGate || isActive ? 2.5 : 1.5;
        ctx.setLineDash(specimenInGate ? [] : [7, 5]);
        ctx.strokeRect(-48, -cal.laneHeight / 2 + 6, 96, cal.laneHeight - 12);
        ctx.setLineDash([]);
      }

      // Vertical brass vernier spine & graduated millimeter ruler
      const spineX = 34;
      const maxHalfPx = (cfg.MAX_APERTURE_MM * cfg.MM_TO_PX) / 2;
      ctx.fillStyle = "rgba(26, 22, 16, 0.85)";
      ctx.fillRect(spineX - 5, -maxHalfPx - 12, 16, (maxHalfPx + 12) * 2);
      ctx.strokeStyle = pal.brassDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(spineX - 5, -maxHalfPx - 12, 16, (maxHalfPx + 12) * 2);

      // Millimeter tick marks mirrored from center (5mm major ticks)
      for (let mm = 10; mm <= 40; mm += 5) {
        const yOff = (mm * cfg.MM_TO_PX) / 2;
        const isMajor = mm % 10 === 0;
        ctx.strokeStyle = isMajor ? pal.brassLight : "rgba(212, 162, 89, 0.5)";
        ctx.lineWidth = isMajor ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(spineX - 4, -yOff);
        ctx.lineTo(spineX + (isMajor ? 6 : 2), -yOff);
        ctx.moveTo(spineX - 4, yOff);
        ctx.lineTo(spineX + (isMajor ? 6 : 2), yOff);
        ctx.stroke();
      }

      // Tolerance band indicator inside caliper gap
      ctx.strokeStyle = cal.successFlash > 0
        ? pal.emeraldGood
        : cal.jamFlash > 0
          ? pal.dangerCoral
          : "rgba(90, 228, 150, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(-26, -jawGapHalf - tolPx / 2, 52, (jawGapHalf + tolPx / 2) * 2);
      ctx.setLineDash([]);

      // Draw Upper & Lower Brass Pressed-Flora Caliper Jaws
      const jawColor = cal.jamFlash > 0
        ? pal.dangerCoral
        : cal.successFlash > 0
          ? pal.emeraldGood
          : cal.sporeExposed
            ? pal.sporeGlow
            : isActive
              ? pal.brassLight
              : pal.brassBase;

      [-1, 1].forEach(function (sign) {
        const tipY = sign * jawGapHalf;
        ctx.fillStyle = jawColor;
        ctx.strokeStyle = "#2b1d0c";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-26, tipY);
        ctx.lineTo(32, tipY);
        ctx.lineTo(32, tipY + sign * 12);
        ctx.lineTo(-14, tipY + sign * 12);
        ctx.lineTo(-26, tipY + sign * 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Botanical engraving accent on brass jaw
        ctx.fillStyle = "#3a2810";
        ctx.beginPath();
        ctx.arc(10, tipY + sign * 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Digital/Vernier millimeter readout badge
      const badgeY = -cal.laneHeight / 2 + 16;
      ctx.fillStyle = "rgba(8, 22, 18, 0.92)";
      ctx.strokeStyle = cal.sporeExposed ? pal.sporeGlow : isActive ? pal.brassLight : pal.brassDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-38, badgeY - 12, 76, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cal.sporeExposed ? pal.sporeGlow : pal.parchment;
      ctx.font = "bold 12px 'Consolas', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cal.targetApertureMm.toFixed(1) + " mm", 0, badgeY - 1);

      if (cal.sporeExposed) {
        ctx.fillStyle = pal.sporeGlow;
        ctx.font = "bold 10px 'Segoe UI', sans-serif";
        ctx.fillText("HOLD! SPORES", 0, cal.laneHeight / 2 - 14);
      } else if (level.isTutorial) {
        const nearby = state.specimens.find(function (sp) {
          return !sp.sorted && !sp.jammed && sp.laneIndex === cal.laneIndex && sp.inLens;
        });
        if (nearby) {
          const delta = nearby.widthMm - cal.targetApertureMm;
          const aligned = Math.abs(delta) <= level.toleranceMm + 1e-6;
          ctx.fillStyle = aligned ? pal.emeraldGood : pal.amberGold;
          ctx.font = "bold 11px 'Consolas', monospace";
          ctx.fillText(
            aligned
              ? "ALIGNED — PRESS SPACE!"
              : (delta > 0 ? "WIDEN +" : "NARROW ") + delta.toFixed(1) + " mm",
            0,
            cal.laneHeight / 2 - 14
          );
        } else if (isActive) {
          ctx.fillStyle = "rgba(244, 236, 216, 0.65)";
          ctx.font = "600 10px 'Segoe UI', sans-serif";
          ctx.fillText("±" + level.toleranceMm.toFixed(1) + " mm TOL", 0, cal.laneHeight / 2 - 14);
        }
      } else if (isActive) {
        ctx.fillStyle = "rgba(244, 236, 216, 0.65)";
        ctx.font = "600 10px 'Segoe UI', sans-serif";
        ctx.fillText("±" + level.toleranceMm.toFixed(1) + " mm TOL", 0, cal.laneHeight / 2 - 14);
      }

      ctx.restore();
    });
  }

  HC.CALIPER = {
    selectLane: selectLane,
    cycleLane: cycleLane,
    clampAperture: clampAperture,
    adjustActiveAperture: adjustActiveAperture,
    setApertureDirect: setApertureDirect,
    triggerClamp: triggerClamp,
    update: update,
    drawCalipers: drawCalipers
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.CALIPER;
  }
})(typeof window !== "undefined" ? window : globalThis);
