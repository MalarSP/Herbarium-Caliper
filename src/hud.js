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

    // Level tag
    ctx.fillStyle = pal.brassLight;
    ctx.font = "bold 16px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(level.code, 20, 44);

    // Required meters: Sorted, Health, Spores
    drawMeter(
      ctx,
      118,
      40,
      195,
      16,
      state.sortedCount / Math.max(1, level.quota),
      pal.emeraldGood,
      "SORTED",
      state.sortedCount + " / " + level.quota
    );

    drawMeter(
      ctx,
      343,
      40,
      195,
      16,
      state.integrity / cfg.MAX_INTEGRITY,
      state.integrity > 35 ? pal.tideFlood : pal.dangerCoral,
      "HEALTH",
      Math.round(state.integrity) + "%"
    );

    drawMeter(
      ctx,
      568,
      40,
      195,
      16,
      state.contamination / cfg.MAX_CONTAMINATION,
      state.contamination < 60 ? pal.sporeGlow : pal.dangerCoral,
      "SPORES",
      Math.round(state.contamination) + "%"
    );

    // Flow Direction & Countdown
    const tide = state.tide;
    const tideX = 795;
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
    ctx.fillText(isFlood ? "FLOW: L → R" : "FLOW: R → L", tideX + 12, 32);

    ctx.fillStyle = tide.reversing ? pal.tideWarn : pal.parchment;
    ctx.font = "bold 12px 'Consolas', monospace";
    ctx.textAlign = "right";
    ctx.fillText((tide.reversing ? "FLIP " : "") + tide.timerSec.toFixed(1) + "s", tideX + 228, 32);

    const tideRatio = Math.max(0, Math.min(1, tide.timerSec / Math.max(1, tide.intervalSec)));
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(tideX + 12, 44, 216, 7);
    ctx.fillStyle = tideColor;
    ctx.fillRect(tideX + 12, 44, 216 * tideRatio, 7);

    // Score
    ctx.textAlign = "right";
    ctx.fillStyle = pal.parchmentMuted;
    ctx.font = "600 10px 'Segoe UI', sans-serif";
    ctx.fillText("SCORE", W - 22, 24);

    ctx.fillStyle = pal.amberGold;
    ctx.font = "bold 22px 'Consolas', monospace";
    ctx.fillText(String(state.score + state.totalScore), W - 22, 52);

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
      ctx.fillStyle = pal.parchmentMuted;
      ctx.font = "600 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("CALIPER WIDTH (±" + level.toleranceMm.toFixed(1) + " mm)", 22, barY + 24);

      ctx.fillStyle = cal.sporeExposed ? pal.sporeGlow : pal.brassLight;
      ctx.font = "bold 24px 'Consolas', monospace";
      ctx.fillText(cal.targetApertureMm.toFixed(1) + " mm", 22, barY + 54);

      if (cal.sporeExposed) {
        ctx.fillStyle = "rgba(38, 16, 56, 0.92)";
        ctx.strokeStyle = pal.sporeGlow;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(178, barY + 27, 186, 32, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal.sporeGlow;
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("WAIT! PURPLE CLOUD", 178 + 93, barY + 43);
      }
    }

    // Essential controls only
    if (state.mode === "playing") {
      const btnY = barY + 22;
      drawButton(ctx, buttons, 456, btnY, 72, 40, "- 0.5", pal.brassBase, function () {
        HC.CALIPER.adjustActiveAperture(state, -cfg.FINE_STEP_MM);
      });
      drawButton(ctx, buttons, 540, btnY, 176, 40, "CLAMP [SPACE]", pal.emeraldGood, function () {
        HC.CALIPER.triggerClamp(state, state.activeLaneIndex);
      });
      drawButton(ctx, buttons, 728, btnY, 72, 40, "+ 0.5", pal.brassBase, function () {
        HC.CALIPER.adjustActiveAperture(state, cfg.FINE_STEP_MM);
      });

      if (level.lanes.length > 1) {
        drawButton(ctx, buttons, 818, btnY, 118, 40, "LANE [TAB]", pal.tideFlood, function () {
          HC.CALIPER.cycleLane(state);
        });
      }

      drawButton(ctx, buttons, W - 214, btnY, 88, 40, "HELP [H]", pal.tideFlood, function () {
        state.mode = "briefing";
      });
      drawButton(ctx, buttons, W - 116, btnY, 96, 40, "RESTART [R]", pal.amberGold, function () {
        HC.INPUT.startLevel(state, state.levelIndex, state.levelIndex > 0, true);
      });

      if (HC.INPUT && HC.INPUT.registerButtons) {
        HC.INPUT.registerButtons(buttons);
      }
    }

    ctx.restore();
  }

  function drawTutorialBanner(ctx, state) {
    if (state.mode !== "playing") return;
    if (!state.tutorial || !state.tutorial.enabled || !state.tutorial.message) return;

    const pal = HC.CONFIG.PALETTE;
    const W = HC.CONFIG.WIDTH;
    const y = HC.CONFIG.HUD_HEIGHT + 16;
    const bannerW = 760;
    const bannerX = (W - bannerW) / 2;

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
    ctx.fillText(state.tutorial.message, W / 2, y + 18);
    ctx.restore();
  }

  function draw(ctx, state, level) {
    drawTopHud(ctx, state, level);
    drawBottomBar(ctx, state, level);
    drawTutorialBanner(ctx, state);
  }

  HC.HUD = {
    drawTopHud: drawTopHud,
    drawBottomBar: drawBottomBar,
    drawTutorialBanner: drawTutorialBanner,
    draw: draw
  };
})(typeof window !== "undefined" ? window : globalThis);
