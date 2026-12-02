(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function drawBotanicalShape(ctx, sp, halfH, halfW) {
    ctx.fillStyle = sp.color;
    ctx.strokeStyle = sp.veinColor;
    ctx.lineWidth = 1.5;

    switch (sp.shape) {
      case "fern": {
        // Pressed pinnate fern frond: central rachis + symmetric pinnae reaching exact halfH
        ctx.beginPath();
        ctx.moveTo(-halfW, 0);
        ctx.lineTo(halfW, 0);
        ctx.stroke();

        const pairs = 5;
        for (let i = 0; i < pairs; i++) {
          const px = -halfW * 0.72 + (i / (pairs - 1)) * (halfW * 1.44);
          const taper = 1 - Math.abs(i - 1.5) * 0.16;
          const span = halfH * Math.max(0.55, taper);
          [-1, 1].forEach(function (side) {
            ctx.beginPath();
            ctx.ellipse(px, side * span * 0.52, 5.5, span * 0.48, side * 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
        break;
      }

      case "samara": {
        // Seed nutlet + asymmetric samara wing filling [-halfH, +halfH]
        ctx.beginPath();
        ctx.moveTo(-halfW * 0.7, 0);
        ctx.quadraticCurveTo(-halfW * 0.2, -halfH, halfW * 0.9, -halfH * 0.55);
        ctx.quadraticCurveTo(halfW, 0, halfW * 0.75, halfH * 0.7);
        ctx.quadraticCurveTo(0, halfH, -halfW * 0.7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Nutlet core
        ctx.fillStyle = sp.veinColor;
        ctx.beginPath();
        ctx.ellipse(-halfW * 0.45, 0, 7, halfH * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "ginkgo": {
        // Dichotomous ginkgo biloba fan spanning exact [-halfH, +halfH]
        ctx.beginPath();
        ctx.moveTo(-halfW * 0.9, 0);
        ctx.lineTo(-halfW * 0.35, 0);
        ctx.quadraticCurveTo(halfW * 0.2, -halfH * 1.05, halfW * 0.85, -halfH);
        ctx.quadraticCurveTo(halfW * 0.98, -halfH * 0.25, halfW * 0.45, 0);
        ctx.quadraticCurveTo(halfW * 0.98, halfH * 0.25, halfW * 0.85, halfH);
        ctx.quadraticCurveTo(halfW * 0.2, halfH * 1.05, -halfW * 0.35, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Radiating veins
        for (let v = -3; v <= 3; v++) {
          ctx.beginPath();
          ctx.moveTo(-halfW * 0.35, 0);
          ctx.lineTo(halfW * 0.78, (v / 3) * halfH * 0.85);
          ctx.stroke();
        }
        break;
      }

      case "orchid": {
        // Pressed orchid labellum with ruffled top/bottom lobes
        ctx.beginPath();
        ctx.moveTo(-halfW * 0.85, 0);
        ctx.bezierCurveTo(-halfW * 0.3, -halfH, halfW * 0.5, -halfH, halfW * 0.85, -halfH * 0.35);
        ctx.quadraticCurveTo(halfW * 0.55, 0, halfW * 0.85, halfH * 0.35);
        ctx.bezierCurveTo(halfW * 0.5, halfH, -halfW * 0.3, halfH, -halfW * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 240, 200, 0.45)";
        ctx.beginPath();
        ctx.ellipse(0, 0, halfW * 0.32, halfH * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "cedar": {
        // Woody pressed cedar bract scale
        ctx.beginPath();
        ctx.moveTo(-halfW * 0.85, 0);
        ctx.lineTo(-halfW * 0.1, -halfH);
        ctx.quadraticCurveTo(halfW * 0.9, -halfH * 0.7, halfW * 0.9, 0);
        ctx.quadraticCurveTo(halfW * 0.9, halfH * 0.7, -halfW * 0.1, halfH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        for (let r = -2; r <= 2; r++) {
          ctx.beginPath();
          ctx.moveTo(-halfW * 0.6, 0);
          ctx.lineTo(halfW * 0.65, (r / 2) * halfH * 0.6);
          ctx.stroke();
        }
        break;
      }

      default: {
        // Sacred lotus sepal
        ctx.beginPath();
        ctx.moveTo(-halfW, 0);
        ctx.quadraticCurveTo(0, -halfH * 1.12, halfW, 0);
        ctx.quadraticCurveTo(0, halfH * 1.12, -halfW, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-halfW * 0.85, 0);
        ctx.lineTo(halfW * 0.85, 0);
        ctx.stroke();
        break;
      }
    }
  }

  function drawSpecimenGuidesAndTag(ctx, sp, halfH, halfW, level) {
    const pal = HC.CONFIG.PALETTE;

    // Pressed-flora glass slide mount outline
    ctx.strokeStyle = sp.sorted
      ? "rgba(90, 228, 150, 0.7)"
      : sp.jammed
        ? "rgba(255, 107, 107, 0.8)"
        : "rgba(244, 236, 216, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-halfW - 4, -halfH - 2, (halfW + 4) * 2, halfH * 2 + 4);

    // Dimension ticks at exact top/bottom margins for visual caliper calibration
    ctx.strokeStyle = pal.amberGold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-halfW - 9, -halfH);
    ctx.lineTo(-halfW - 2, -halfH);
    ctx.moveTo(-halfW - 9, halfH);
    ctx.lineTo(-halfW - 2, halfH);
    ctx.moveTo(-halfW - 6, -halfH);
    ctx.lineTo(-halfW - 6, halfH);
    ctx.stroke();

    // Herbarium parchment tag above specimen
    const showExactMm = !level.hideNumbersOutsideLens || sp.inLens || sp.sorted;
    const tagText = sp.sorted
      ? "ARCHIVED"
      : showExactMm
        ? sp.widthMm.toFixed(1) + " mm"
        : sp.classTag;

    ctx.fillStyle = sp.sorted
      ? "rgba(24, 72, 48, 0.92)"
      : showExactMm
        ? "rgba(244, 236, 216, 0.94)"
        : "rgba(18, 38, 34, 0.9)";
    ctx.strokeStyle = sp.sorted ? pal.emeraldGood : pal.brassBase;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-28, -halfH - 22, 56, 16, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sp.sorted
      ? pal.emeraldGood
      : showExactMm
        ? "#1e1a12"
        : pal.amberGold;
    ctx.font = "bold 10px 'Consolas', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tagText, 0, -halfH - 14);
  }

  function drawSpecimens(ctx, state, level) {
    const cfg = HC.CONFIG;
    state.specimens.forEach(function (sp) {
      const halfH = (sp.widthMm * cfg.MM_TO_PX) / 2;
      const halfW = Math.max(20, (sp.lengthMm * cfg.MM_TO_PX) / 4.2);

      ctx.save();
      ctx.globalAlpha = sp.opacity;
      ctx.translate(sp.x, sp.y);
      drawBotanicalShape(ctx, sp, halfH, halfW);
      drawSpecimenGuidesAndTag(ctx, sp, halfH, halfW, level);
      ctx.restore();
    });
  }

  HC.FLORA_RENDERER = {
    drawBotanicalShape: drawBotanicalShape,
    drawSpecimens: drawSpecimens
  };
})(typeof window !== "undefined" ? window : globalThis);
