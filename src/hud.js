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

  function draw(ctx, state, level) {
    drawTopHud(ctx, state, level);
  }

  HC.HUD = {
    drawTopHud: drawTopHud,
    draw: draw
  };
})(typeof window !== "undefined" ? window : globalThis);
