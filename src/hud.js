(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function drawMeter(ctx, x, y, w, h, ratio, fillColor, label, valueText) {
    const pal = HC.CONFIG.PALETTE;
    ctx.fillStyle = "rgba(8, 22, 18, 0.9)";
    ctx.strokeStyle = "rgba(212, 162, 89, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.stroke();

    const clamped = Math.max(0, Math.min(1, ratio));
    if (clamped > 0) {
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * clamped), h - 4, 3);
      ctx.fill();
    }

    ctx.fillStyle = pal.parchmentMuted;
    ctx.font = "600 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, x, y - 5);

    ctx.fillStyle = pal.parchment;
    ctx.font = "bold 11px 'Consolas', monospace";
    ctx.textAlign = "right";
    ctx.fillText(valueText, x + w, y - 5);
  }

  function drawTopHud(ctx, state, level) {
    const cfg = HC.CONFIG;
    const pal = cfg.PALETTE;
    const W = cfg.WIDTH;

    ctx.save();
    ctx.fillStyle = "rgba(7, 18, 15, 0.92)";
    ctx.fillRect(0, 0, W, cfg.HUD_HEIGHT);
    ctx.strokeStyle = "rgba(212, 162, 89, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cfg.HUD_HEIGHT);
    ctx.lineTo(W, cfg.HUD_HEIGHT);
    ctx.stroke();

    // Left: Level & Quota progress
    ctx.fillStyle = pal.brassLight;
    ctx.font = "bold 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(level.code + " · " + level.title, 20, 24);

    drawMeter(
      ctx,
      20,
      46,
      210,
      16,
      state.sortedCount / Math.max(1, level.quota),
      pal.emeraldGood,
      "SORTED QUOTA",
      state.sortedCount + " / " + level.quota
    );

    // Center-left: Integrity & Spore Contamination
    drawMeter(
      ctx,
      260,
      46,
      190,
      16,
      state.integrity / cfg.MAX_INTEGRITY,
      state.integrity > 35 ? pal.tideFlood : pal.dangerCoral,
      "CALIPER INTEGRITY",
      Math.round(state.integrity) + "%"
    );

    drawMeter(
      ctx,
      480,
      46,
      190,
      16,
      state.contamination / cfg.MAX_CONTAMINATION,
      state.contamination < 60 ? pal.sporeGlow : pal.dangerCoral,
      "SPORE CONTAMINATION",
      Math.round(state.contamination) + "%"
    );

    // Center-right: Tide Reversal Dial
    const tide = state.tide;
    const tideX = 710;
    const isFlood = tide.phase === "flood";
    const tideColor = tide.reversing ? pal.tideWarn : isFlood ? pal.tideFlood : pal.tideEbb;

    ctx.fillStyle = "rgba(12, 30, 26, 0.95)";
    ctx.strokeStyle = tideColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(tideX, 14, 240, 48, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tideColor;
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      isFlood ? "FLOOD TIDE  (L → R)" : "EBB TIDE  (R → L)",
      tideX + 12,
      32
    );

    ctx.fillStyle = tide.reversing ? pal.tideWarn : pal.parchment;
    ctx.font = "bold 12px 'Consolas', monospace";
    ctx.textAlign = "right";
    ctx.fillText(
      (tide.reversing ? "REVERSING " : "NEXT ") + tide.timerSec.toFixed(1) + "s",
      tideX + 228,
      32
    );

    // Tide timer progress bar inside dial
    const tideRatio = Math.max(0, Math.min(1, tide.timerSec / Math.max(1, tide.intervalSec)));
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(tideX + 12, 44, 216, 8);
    ctx.fillStyle = tideColor;
    ctx.fillRect(tideX + 12, 44, 216 * tideRatio, 8);

    // Right: Score & Streak
    ctx.textAlign = "right";
    ctx.fillStyle = pal.parchmentMuted;
    ctx.font = "600 11px 'Segoe UI', sans-serif";
    ctx.fillText("SCORE  /  STREAK", W - 22, 24);

    ctx.fillStyle = pal.amberGold;
    ctx.font = "bold 22px 'Consolas', monospace";
    ctx.fillText(String(state.score + state.totalScore).padStart(5, "0") + "  ×" + Math.max(1, state.streak), W - 22, 52);

    ctx.restore();
  }

  function drawButton(ctx, buttons, x, y, w, h, label, accentColor, onClick) {
    const pal = HC.CONFIG.PALETTE;
    ctx.fillStyle = "rgba(16, 40, 34, 0.94)";
    ctx.strokeStyle = accentColor || pal.brassBase;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.parchment;
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2);

    buttons.push({ x: x, y: y, w: w, h: h, onClick: onClick });
  }

  function drawBottomBar(ctx, state, level) {
    const cfg = HC.CONFIG;
    const pal = cfg.PALETTE;
    const W = cfg.WIDTH;
    const H = cfg.HEIGHT;
    const barY = H - cfg.BOTTOM_BAR_HEIGHT;
    const buttons = [];

    ctx.save();
    ctx.fillStyle = "rgba(7, 18, 15, 0.94)";
    ctx.fillRect(0, barY, W, cfg.BOTTOM_BAR_HEIGHT);
    ctx.strokeStyle = "rgba(212, 162, 89, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, barY);
    ctx.lineTo(W, barY);
    ctx.stroke();

    const cal = state.calipers[state.activeLaneIndex] || state.calipers[0];
    if (cal) {
      // Active Caliper Vernier Readout
      ctx.fillStyle = pal.parchmentMuted;
      ctx.font = "600 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        "ACTIVE CALIPER · " + cal.label + " (±" + level.toleranceMm.toFixed(1) + " mm)",
        22,
        barY + 20
      );

      ctx.fillStyle = cal.sporeExposed ? pal.sporeGlow : pal.brassLight;
      ctx.font = "bold 24px 'Consolas', monospace";
      ctx.fillText(cal.targetApertureMm.toFixed(1) + " mm", 22, barY + 52);

      // Spore cycle status pill
      const sporeText = !state.sporeSpawner.active
        ? "SPORES: TUTORIAL SAFE (" + Math.max(0, (level.sporeGraceUntilSorted || 0) - state.sortedCount) + " left)"
        : cal.sporeExposed
          ? "SPORE OVERLAP — HOLD!"
          : "SPORE CYCLE: CLEAN WINDOW";
      const sporeColor = !state.sporeSpawner.active
        ? pal.emeraldGood
        : cal.sporeExposed
          ? pal.sporeGlow
          : pal.tideFlood;

      ctx.fillStyle = "rgba(12, 28, 24, 0.9)";
      ctx.strokeStyle = sporeColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(172, barY + 34, 218, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sporeColor;
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sporeText, 172 + 109, barY + 49);
    }

    // Interactive Vernier & Clamp Buttons
    if (state.mode === "playing") {
      const btnY = barY + 22;
      drawButton(ctx, buttons, 412, btnY, 64, 40, "-2.0", pal.brassDark, function () {
        HC.CALIPER.adjustActiveAperture(state, -cfg.COARSE_STEP_MM);
      });
      drawButton(ctx, buttons, 484, btnY, 64, 40, "-0.5", pal.brassBase, function () {
        HC.CALIPER.adjustActiveAperture(state, -cfg.FINE_STEP_MM);
      });
      drawButton(ctx, buttons, 558, btnY, 152, 40, "CLAMP [SPACE]", pal.emeraldGood, function () {
        HC.CALIPER.triggerClamp(state, state.activeLaneIndex);
      });
      drawButton(ctx, buttons, 720, btnY, 64, 40, "+0.5", pal.brassBase, function () {
        HC.CALIPER.adjustActiveAperture(state, cfg.FINE_STEP_MM);
      });
      drawButton(ctx, buttons, 792, btnY, 64, 40, "+2.0", pal.brassDark, function () {
        HC.CALIPER.adjustActiveAperture(state, cfg.COARSE_STEP_MM);
      });

      if (level.lanes.length > 1) {
        drawButton(ctx, buttons, 868, btnY, 112, 40, "LANE [TAB]", pal.tideFlood, function () {
          HC.CALIPER.cycleLane(state);
        });
      }

      drawButton(ctx, buttons, W - 294, btnY, 82, 40, "BRIEF [H]", pal.tideFlood, function () {
        state.mode = "briefing";
      });
      drawButton(ctx, buttons, W - 204, btnY, 98, 40, "RESTART [R]", pal.amberGold, function () {
        HC.INPUT.startLevel(state, state.levelIndex, state.levelIndex > 0, true);
      });
      drawButton(
        ctx,
        buttons,
        W - 98,
        btnY,
        78,
        40,
        state.ui.muted ? "MUTED" : "AUDIO",
        pal.parchmentMuted,
        function () {
          state.ui.muted = !state.ui.muted;
          if (HC.AUDIO && HC.AUDIO.setMuted) HC.AUDIO.setMuted(state.ui.muted);
        }
      );

      if (HC.INPUT && HC.INPUT.registerButtons) {
        HC.INPUT.registerButtons(buttons);
      }
    }

    ctx.restore();
  }

  function drawTutorialBanner(ctx, state, level) {
    if (state.mode !== "playing") return;
    if (!state.tutorial || !state.tutorial.enabled || !state.tutorial.message) return;

    const pal = HC.CONFIG.PALETTE;
    const y = HC.CONFIG.HUD_HEIGHT + 16;
    const bannerW = 916;
    const bannerX = 18;

    ctx.save();
    ctx.fillStyle = "rgba(10, 28, 24, 0.92)";
    ctx.strokeStyle = state.sporeSpawner.active ? pal.sporeGlow : pal.tideFlood;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bannerX, y, bannerW, 36, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.parchment;
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.tutorial.message, bannerX + bannerW / 2, y + 18);
    ctx.restore();
  }

  function drawSpecimenFieldCard(ctx, state) {
    if (state.mode !== "playing") return;
    const cal = state.calipers[state.activeLaneIndex];
    if (!cal) return;

    const focusSpec = state.specimens.find(function (sp) {
      return !sp.sorted && !sp.jammed && sp.laneIndex === cal.laneIndex && sp.inLens;
    });
    if (!focusSpec) return;

    const pal = HC.CONFIG.PALETTE;
    const cardW = 310;
    const cardX = HC.CONFIG.WIDTH - cardW - 18;
    const cardY = HC.CONFIG.HUD_HEIGHT + 16;

    ctx.save();
    ctx.fillStyle = "rgba(10, 26, 22, 0.9)";
    ctx.strokeStyle = "rgba(212, 162, 89, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, 66, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.brassLight;
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(focusSpec.name + " · " + focusSpec.widthMm.toFixed(1) + " mm", cardX + 12, cardY + 20);

    ctx.fillStyle = pal.tideFlood;
    ctx.font = "italic 11px 'Georgia', serif";
    ctx.fillText(focusSpec.latin, cardX + 12, cardY + 37);

    ctx.fillStyle = pal.parchmentMuted;
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.fillText(focusSpec.note.slice(0, 48) + (focusSpec.note.length > 48 ? "…" : ""), cardX + 12, cardY + 54);
    ctx.restore();
  }

  function draw(ctx, state, level) {
    drawTopHud(ctx, state, level);
    drawBottomBar(ctx, state, level);
    drawTutorialBanner(ctx, state, level);
    drawSpecimenFieldCard(ctx, state);
  }

  HC.HUD = {
    drawTopHud: drawTopHud,
    drawBottomBar: drawBottomBar,
    drawTutorialBanner: drawTutorialBanner,
    drawSpecimenFieldCard: drawSpecimenFieldCard,
    draw: draw
  };
})(typeof window !== "undefined" ? window : globalThis);
