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

  function drawFlumes(ctx, state, level) {
    const cfg = HC.CONFIG;
    const pal = cfg.PALETTE;
    const tide = state.tide;
    const W = cfg.WIDTH;
    const isFlood = tide.phase === "flood";
    const flowColor = tide.reversing
      ? pal.tideWarn
      : isFlood
        ? pal.tideFlood
        : pal.tideEbb;

    level.lanes.forEach(function (lane, idx) {
      const top = lane.y - lane.height / 2;
      const h = lane.height;
      const isActiveLane = idx === state.activeLaneIndex;

      // Glass flume water fill
      const waterGrad = ctx.createLinearGradient(0, top, 0, top + h);
      waterGrad.addColorStop(0, "rgba(18, 62, 56, 0.58)");
      waterGrad.addColorStop(0.5, isFlood ? "rgba(25, 92, 84, 0.44)" : "rgba(24, 72, 108, 0.46)");
      waterGrad.addColorStop(1, "rgba(12, 44, 40, 0.64)");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, top, W, h);

      // Active lane rim highlight
      ctx.strokeStyle = isActiveLane ? "rgba(212, 162, 89, 0.8)" : "rgba(212, 162, 89, 0.28)";
      ctx.lineWidth = isActiveLane ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.lineTo(W, top);
      ctx.moveTo(0, top + h);
      ctx.lineTo(W, top + h);
      ctx.stroke();

      // Animated current chevrons along center of lane
      ctx.save();
      ctx.strokeStyle = flowColor;
      ctx.globalAlpha = tide.reversing ? 0.38 + Math.sin(state.elapsedSec * 10) * 0.2 : 0.24;
      ctx.lineWidth = 2;
      const spacing = 80;
      const startX = ((tide.flowOffset % spacing) + spacing) % spacing - spacing;
      for (let x = startX; x < W + spacing; x += spacing) {
        const dir = tide.direction;
        ctx.beginPath();
        ctx.moveTo(x - dir * 10, lane.y - 12);
        ctx.lineTo(x + dir * 8, lane.y);
        ctx.lineTo(x - dir * 10, lane.y + 12);
        ctx.stroke();
      }
      ctx.restore();

      // Illuminated optical inspection lens around the caliper station
      const lensRadius = 118;
      const lensGrad = ctx.createRadialGradient(
        lane.caliperX,
        lane.y,
        16,
        lane.caliperX,
        lane.y,
        lensRadius
      );
      lensGrad.addColorStop(0, "rgba(244, 236, 216, 0.14)");
      lensGrad.addColorStop(0.75, "rgba(77, 224, 200, 0.06)");
      lensGrad.addColorStop(1, "rgba(77, 224, 200, 0)");
      ctx.fillStyle = lensGrad;
      ctx.beginPath();
      ctx.arc(lane.caliperX, lane.y, lensRadius, 0, Math.PI * 2);
      ctx.fill();

      // Lane label badge on left brass rail
      ctx.save();
      ctx.fillStyle = isActiveLane ? pal.brassLight : pal.parchmentMuted;
      ctx.font = "600 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        lane.label + (level.lanes.length > 1 ? "  [" + (idx + 1) + "]" : ""),
        18,
        top + 18
      );
      if (lane.targetBinRange) {
        ctx.fillStyle = "rgba(244, 236, 216, 0.55)";
        ctx.font = "11px 'Segoe UI', sans-serif";
        ctx.fillText(lane.targetBinRange.label, 18, top + h - 9);
      }
      ctx.restore();
      // Dual-target brass archive chutes on exit side of flume
      const exitX = isFlood ? W - 64 : 8;
      ctx.save();
      ctx.fillStyle = "rgba(12, 34, 28, 0.85)";
      ctx.strokeStyle = isActiveLane ? pal.brassLight : "rgba(212, 162, 89, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(exitX, top + 12, 56, h - 24, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = flowColor;
      ctx.font = "bold 9px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ARCHIVE", exitX + 28, lane.y - 6);
      ctx.fillStyle = pal.parchmentMuted;
      ctx.font = "9px 'Consolas', monospace";
      ctx.fillText(isFlood ? "FLOOD" : "EBB", exitX + 28, lane.y + 9);
      ctx.restore();
    });

    // Draw brass manifold linkage between split lanes in Level 2
    if (state.calipers.length > 1) {
      const c0 = state.calipers[0];
      const c1 = state.calipers[1];
      ctx.save();
      ctx.strokeStyle = "rgba(212, 162, 89, 0.35)";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y + c0.laneHeight / 2);
      ctx.lineTo(c1.x, c1.y - c1.laneHeight / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  HC.TIDE = {
    update: update,
    reverseTide: reverseTide,
    drawFlumes: drawFlumes
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.TIDE;
  }
})(typeof window !== "undefined" ? window : globalThis);
