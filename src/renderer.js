(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function drawConservatoryBackdrop(ctx, state) {
    const cfg = HC.CONFIG;
    const W = cfg.WIDTH;
    const H = cfg.HEIGHT;

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#091b16");
    grad.addColorStop(0.5, "#0f2720");
    grad.addColorStop(1, "#06110e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle glasshouse moonlight beams
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const bx = 170 + i * 310;
      const beam = ctx.createLinearGradient(bx, 0, bx + 120, H);
      beam.addColorStop(0, "rgba(130, 232, 208, 0.05)");
      beam.addColorStop(0.6, "rgba(130, 232, 208, 0.015)");
      beam.addColorStop(1, "rgba(130, 232, 208, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx - 60, 0);
      ctx.lineTo(bx + 90, 0);
      ctx.lineTo(bx + 220, H);
      ctx.lineTo(bx + 20, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Victorian conservatory glass arch bays
    ctx.save();
    const bayCount = 5;
    const bayW = W / bayCount;
    for (let b = 0; b < bayCount; b++) {
      const x0 = b * bayW;
      const cx = x0 + bayW / 2;
      ctx.strokeStyle = "rgba(212, 162, 89, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, H - 80);
      ctx.lineTo(x0, 175);
      ctx.quadraticCurveTo(cx, 62, x0 + bayW, 175);
      ctx.lineTo(x0 + bayW, H - 80);
      ctx.stroke();

      // Inner mullion rib
      ctx.strokeStyle = "rgba(116, 219, 198, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 118);
      ctx.lineTo(cx, H - 84);
      ctx.stroke();
    }

    // Horizontal conservatory transom bar
    ctx.strokeStyle = "rgba(212, 162, 89, 0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 172);
    ctx.lineTo(W, 172);
    ctx.stroke();
    ctx.restore();

    // Ambient conservatory silhouettes (background ferns)
    drawAmbientFoliage(ctx, state.elapsedSec);
  }

  function drawAmbientFoliage(ctx, t) {
    ctx.save();
    ctx.fillStyle = "rgba(18, 56, 42, 0.55)";
    const clusters = [
      { x: 65, y: 638, scale: 1.0, flip: 1 },
      { x: 1215, y: 638, scale: 1.0, flip: -1 },
      { x: 148, y: 642, scale: 0.72, flip: 1 },
      { x: 1135, y: 642, scale: 0.72, flip: -1 }
    ];
    clusters.forEach(function (c, idx) {
      const sway = Math.sin(t * 0.9 + idx * 1.4) * 4;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.flip * c.scale, c.scale);
      for (let f = -2; f <= 2; f++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(f * 26 + sway, -58, f * 48 + sway, -108 + Math.abs(f) * 14);
        ctx.quadraticCurveTo(f * 18 + sway, -44, 0, 0);
        ctx.fill();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  function drawScene(ctx, state) {
    const cfg = HC.CONFIG;
    ctx.save();
    ctx.clearRect(0, 0, cfg.WIDTH, cfg.HEIGHT);

    // Optional screen shake on jam or spore burst
    if (state.shake && state.shake.duration > 0) {
      const mag = state.shake.intensity * (state.shake.duration / 0.25);
      const ox = (Math.random() - 0.5) * 2 * mag;
      const oy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(ox, oy);
    }

    drawConservatoryBackdrop(ctx, state);

    const level = HC.LEVELS.getLevelConfig(state.levelIndex);

    if (HC.TIDE && HC.TIDE.drawFlumes) {
      HC.TIDE.drawFlumes(ctx, state, level);
    }
    if (HC.FLORA_RENDERER && HC.FLORA_RENDERER.drawSpecimens) {
      HC.FLORA_RENDERER.drawSpecimens(ctx, state, level);
    }
    if (HC.CALIPER && HC.CALIPER.drawCalipers) {
      HC.CALIPER.drawCalipers(ctx, state, level);
    }
    if (HC.SPORES && HC.SPORES.draw) {
      HC.SPORES.draw(ctx, state);
    }
    if (HC.PARTICLES && HC.PARTICLES.draw) {
      HC.PARTICLES.draw(ctx, state);
    }

    ctx.restore();

    if (HC.HUD && HC.HUD.draw) {
      HC.HUD.draw(ctx, state, level);
    }
    if (HC.OVERLAYS && HC.OVERLAYS.draw) {
      HC.OVERLAYS.draw(ctx, state, level);
    }
  }

  HC.RENDERER = {
    drawConservatoryBackdrop: drawConservatoryBackdrop,
    drawScene: drawScene
  };
})(typeof window !== "undefined" ? window : globalThis);
