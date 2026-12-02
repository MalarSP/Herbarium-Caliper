(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function drawOverlayButton(ctx, buttons, x, y, w, h, label, bgColor, borderColor, textColor, onClick) {
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = "bold 15px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2);

    buttons.push({ x: x, y: y, w: w, h: h, onClick: onClick });
  }

  function drawTitleOverlay(ctx, state) {
    const cfg = HC.CONFIG;
    const pal = cfg.PALETTE;
    const W = cfg.WIDTH;
    const H = cfg.HEIGHT;
    const buttons = [];

    ctx.save();
    ctx.fillStyle = "rgba(5, 14, 12, 0.84)";
    ctx.fillRect(0, 0, W, H);

    // Conservatory brass card
    const cardW = 820;
    const cardH = 500;
    const cx = (W - cardW) / 2;
    const cy = (H - cardH) / 2;

    ctx.fillStyle = "rgba(10, 26, 22, 0.96)";
    ctx.strokeStyle = pal.brassBase;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.tideFlood;
    ctx.font = "bold 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PLANT MEASUREMENT GAME", W / 2, cy + 40);

    ctx.fillStyle = pal.brassLight;
    ctx.font = "bold 42px 'Georgia', serif";
    ctx.fillText("HERBARIUM CALIPER", W / 2, cy + 88);

    ctx.fillStyle = pal.parchment;
    ctx.font = "16px 'Segoe UI', sans-serif";
    ctx.fillText(
      "Measure floating plants and clamp them when they pass through the caliper.",
      W / 2,
      cy + 140
    );

    // Three simple gameplay rules
    const cards = [
      {
        title: "1. MATCH SIZE",
        body: "Use W/S, Up/Down, or Mouse Wheel to match the plant's mm width. Press SPACE to clamp.",
        color: pal.amberGold
      },
      {
        title: "2. WATCH FLOW",
        body: "The water flips between Left→Right and Right→Left. Watch the top Flow timer.",
        color: pal.tideFlood
      },
      {
        title: "3. PURPLE CLOUDS",
        body: "Do NOT adjust or clamp while a purple cloud covers your caliper. Wait for it to pass!",
        color: pal.sporeGlow
      }
    ];

    cards.forEach(function (item, idx) {
      const boxW = 240;
      const boxX = cx + 34 + idx * 256;
      const boxY = cy + 196;
      ctx.fillStyle = "rgba(16, 38, 32, 0.9)";
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, 134, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = item.color;
      ctx.font = "bold 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(item.title, boxX + boxW / 2, boxY + 26);

      ctx.fillStyle = pal.parchmentMuted;
      ctx.font = "12px 'Segoe UI', sans-serif";
      wrapText(ctx, item.body, boxX + boxW / 2, boxY + 54, boxW - 24, 18);
    });

    // Action Buttons
    drawOverlayButton(
      ctx,
      buttons,
      W / 2 - 230,
      cy + 372,
      215,
      50,
      "START LEVEL 1 (TUTORIAL)",
      "rgba(24, 84, 62, 0.95)",
      pal.emeraldGood,
      pal.parchment,
      function () {
        HC.INPUT.startLevel(state, 0, false);
      }
    );

    drawOverlayButton(
      ctx,
      buttons,
      W / 2 + 15,
      cy + 372,
      215,
      50,
      "PLAY LEVEL 2 (SPLIT LANES)",
      "rgba(52, 42, 18, 0.95)",
      pal.brassLight,
      pal.brassLight,
      function () {
        HC.INPUT.startLevel(state, 1, false);
      }
    );

    ctx.fillStyle = pal.parchmentMuted;
    ctx.font = "12px 'Consolas', monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      "Keys: W/S or Arrows = Resize · Space = Clamp · 1/2/Tab = Switch Lane · R = Restart",
      W / 2,
      cy + 462
    );

    if (HC.INPUT && HC.INPUT.registerButtons) {
      HC.INPUT.registerButtons(buttons);
    }
    ctx.restore();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(" ");
    let line = "";
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i] + " ";
      if (ctx.measureText(test).width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), x, curY);
        line = words[i] + " ";
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line.trim()) ctx.fillText(line.trim(), x, curY);
  }

  function drawOutcomeOverlay(ctx, state, level) {
    const cfg = HC.CONFIG;
    const pal = cfg.PALETTE;
    const W = cfg.WIDTH;
    const H = cfg.HEIGHT;
    const buttons = [];

    const isVictory = state.mode === "victory";
    const isLevelComplete = state.mode === "level_complete";
    const isWin = isVictory || isLevelComplete;

    ctx.save();
    ctx.fillStyle = "rgba(5, 14, 12, 0.84)";
    ctx.fillRect(0, 0, W, H);

    const cardW = 720;
    const cardH = 446;
    const cx = (W - cardW) / 2;
    const cy = (H - cardH) / 2;

    const accent = isWin ? pal.emeraldGood : pal.dangerCoral;
    ctx.fillStyle = "rgba(10, 26, 22, 0.96)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = "bold 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      isVictory
        ? "ALL CONSERVATORY WINGS CALIBRATED"
        : isLevelComplete
          ? level.code + " COMPLETE"
          : level.code + " FAILED",
      W / 2,
      cy + 36
    );

    ctx.fillStyle = pal.parchment;
    ctx.font = "bold 32px 'Georgia', serif";
    ctx.fillText(
      isVictory
        ? "HERBARIUM MASTERED"
        : isLevelComplete
          ? "SPECIMEN QUOTA ARCHIVED"
          : "CONSERVATORY BREACH",
      W / 2,
      cy + 78
    );

    ctx.fillStyle = pal.parchmentMuted;
    ctx.font = "14px 'Segoe UI', sans-serif";
    const summaryText = isVictory
      ? "You mastered dual-lane pressed-flora calibration across ebb/flood tides and spore plumes."
      : isLevelComplete
        ? "Tutorial calibration complete. Prepare for split-lane dual targets and ±0.5 mm tolerances!"
        : state.loseReason || "Calibrate tighter tolerances and avoid adjusting inside spore-drift clouds.";
    wrapText(ctx, summaryText, W / 2, cy + 114, cardW - 80, 20);

    // Educational precision breakdown via HC.STATE.computeAccuracyReport
    const report = HC.STATE.computeAccuracyReport(state);
    const metrics = [
      { k: "GRADE", v: report.grade },
      { k: "SORTED", v: state.sortedCount + " / " + level.quota },
      { k: "MEAN ERROR", v: report.attempts > 0 ? report.meanErrorMm.toFixed(2) + "mm" : "—" },
      { k: "EXACT RATE", v: report.attempts > 0 ? Math.round(report.exactRatePct) + "%" : "—" },
      { k: "SPORE HITS", v: String(report.sporeIncidents) }
    ];

    metrics.forEach(function (m, idx) {
      const mx = cx + 32 + idx * 132;
      const my = cy + 168;
      ctx.fillStyle = "rgba(16, 38, 32, 0.9)";
      ctx.strokeStyle = "rgba(212, 162, 89, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(mx, my, 122, 68, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.parchmentMuted;
      ctx.font = "600 10px 'Segoe UI', sans-serif";
      ctx.fillText(m.k, mx + 61, my + 22);
      ctx.fillStyle = m.k === "GRADE" ? pal.emeraldGood : pal.amberGold;
      ctx.font = "bold 18px 'Consolas', monospace";
      ctx.fillText(m.v, mx + 61, my + 48);
    });

    // Botanical specimen breakdown strip
    const speciesSummary = Object.keys(state.analytics.sortedBySpecies)
      .map(function (id) {
        const sp = HC.SPECIMENS.CATALOG.find(function (c) {
          return c.id === id;
        });
        return (sp ? sp.name : id) + ": " + state.analytics.sortedBySpecies[id];
      })
      .join("  ·  ");

    ctx.fillStyle = pal.parchmentMuted;
    ctx.font = "12px 'Segoe UI', sans-serif";
    ctx.fillText(
      speciesSummary ? "Archived Flora: " + speciesSummary : "No flora specimens archived this attempt.",
      W / 2,
      cy + 272
    );

    if (isLevelComplete) {
      drawOverlayButton(
        ctx,
        buttons,
        W / 2 - 215,
        cy + 332,
        200,
        48,
        "NEXT: LEVEL 2 [SPACE]",
        "rgba(24, 84, 62, 0.95)",
        pal.emeraldGood,
        pal.parchment,
        function () {
          HC.INPUT.startLevel(state, state.levelIndex + 1, true);
        }
      );
      drawOverlayButton(
        ctx,
        buttons,
        W / 2 + 15,
        cy + 332,
        200,
        48,
        "REPLAY LEVEL 1 [R]",
        "rgba(40, 34, 18, 0.95)",
        pal.brassBase,
        pal.parchment,
        function () {
          HC.INPUT.startLevel(state, 0, false);
        }
      );
    } else {
      drawOverlayButton(
        ctx,
        buttons,
        W / 2 - 215,
        cy + 332,
        200,
        48,
        isVictory ? "PLAY AGAIN [SPACE]" : "RETRY LEVEL [SPACE]",
        "rgba(24, 84, 62, 0.95)",
        pal.emeraldGood,
        pal.parchment,
        function () {
          HC.INPUT.handlePrimaryAction(state);
        }
      );
      drawOverlayButton(
        ctx,
        buttons,
        W / 2 + 15,
        cy + 332,
        200,
        48,
        "TITLE MENU",
        "rgba(22, 34, 30, 0.95)",
        pal.brassBase,
        pal.parchment,
        function () {
          state.mode = "title";
        }
      );
    }

    if (HC.INPUT && HC.INPUT.registerButtons) {
      HC.INPUT.registerButtons(buttons);
    }
    ctx.restore();
  }

  function drawBriefingPopup(ctx, state, level) {
    const cfg = HC.CONFIG;
    const pal = cfg.PALETTE;
    const W = cfg.WIDTH;
    const H = cfg.HEIGHT;
    const buttons = [];

    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 10, 0.72)";
    ctx.fillRect(0, 0, W, H);

    const isL2 = level.lanes.length > 1;
    const cardW = 680;
    const cardH = isL2 ? 410 : 365;
    const cx = (W - cardW) / 2;
    const cy = (H - cardH) / 2;

    ctx.fillStyle = "rgba(10, 26, 22, 0.97)";
    ctx.strokeStyle = pal.tideFlood;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.brassLight;
    ctx.font = "bold 24px 'Georgia', serif";
    ctx.textAlign = "center";
    ctx.fillText(level.code + " — HOW TO PLAY", W / 2, cy + 44);

    const points = [
      {
        tag: "1. MATCH PLANT SIZE",
        text: "Use W / S, Up / Down, or Mouse Wheel to set caliper width within ±" + level.toleranceMm.toFixed(1) + " mm.",
        color: pal.amberGold
      },
      {
        tag: "2. CLAMP INSIDE THE BOX",
        text: "Press SPACE (or click the caliper) when the plant is inside the box.",
        color: pal.emeraldGood
      },
      {
        tag: "3. WATCH WATER DIRECTION",
        text: "Water flips Left ↔ Right every " + level.tideIntervalSec.toFixed(0) + "s. Check the top Flow timer.",
        color: pal.tideFlood
      },
      {
        tag: "4. STOP ON PURPLE CLOUDS",
        text: isL2
          ? "Do NOT move or clamp while a purple cloud touches a caliper. Wait until it passes!"
          : "First 3 plants are safe. After that, don't move or clamp inside purple clouds!",
        color: pal.sporeGlow
      }
    ];

    if (isL2) {
      points.push({
        tag: "5. SWITCH TOP & BOTTOM LANES",
        text: "Press 1, 2, or TAB (or click a lane) to switch calipers. Size shows near the lens.",
        color: pal.brassLight
      });
    }

    const startY = cy + 74;
    const rowStep = 50;
    points.forEach(function (pt, idx) {
      const py = startY + idx * rowStep;
      ctx.fillStyle = "rgba(16, 38, 32, 0.88)";
      ctx.strokeStyle = "rgba(212, 162, 89, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx + 30, py, cardW - 60, 42, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pt.color;
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(pt.tag + ":", cx + 44, py + 15);

      ctx.fillStyle = pal.parchment;
      ctx.font = "12px 'Segoe UI', sans-serif";
      ctx.fillText(pt.text, cx + 44, py + 32);
    });

    const btnY = cy + cardH - 66;
    drawOverlayButton(
      ctx,
      buttons,
      W / 2 - 205,
      btnY,
      215,
      44,
      state.levelElapsedSec > 0 ? "RESUME [SPACE]" : "START [SPACE]",
      "rgba(24, 84, 62, 0.96)",
      pal.emeraldGood,
      pal.parchment,
      function () {
        state.mode = "playing";
        if (HC.AUDIO && HC.AUDIO.ensureContext) HC.AUDIO.ensureContext();
      }
    );

    drawOverlayButton(
      ctx,
      buttons,
      W / 2 + 24,
      btnY,
      180,
      44,
      "MENU",
      "rgba(22, 34, 30, 0.95)",
      pal.brassBase,
      pal.parchment,
      function () {
        state.mode = "title";
      }
    );

    if (HC.INPUT && HC.INPUT.registerButtons) {
      HC.INPUT.registerButtons(buttons);
    }
    ctx.restore();
  }

  function draw(ctx, state, level) {
    if (state.mode === "title") {
      drawTitleOverlay(ctx, state);
    } else if (state.mode === "briefing") {
      drawBriefingPopup(ctx, state, level);
    } else if (
      state.mode === "level_complete" ||
      state.mode === "victory" ||
      state.mode === "gameover"
    ) {
      drawOutcomeOverlay(ctx, state, level);
    }
  }

  HC.OVERLAYS = {
    drawOverlayButton: drawOverlayButton,
    drawTitleOverlay: drawTitleOverlay,
    drawBriefingPopup: drawBriefingPopup,
    drawOutcomeOverlay: drawOutcomeOverlay,
    wrapText: wrapText,
    draw: draw
  };
})(typeof window !== "undefined" ? window : globalThis);
