(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  function spawnSortBurst(x, y, floraColor, isExact) {
    const count = isExact ? 20 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 65 + Math.random() * 115;
      if (!HC.activeState) continue;
      HC.activeState.particles.push({
        kind: "spark",
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: isExact ? 3.5 : 2.6,
        color: i % 2 === 0 ? floraColor : HC.CONFIG.PALETTE.amberGold,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }

    if (HC.activeState) {
      HC.activeState.particles.push({
        kind: "ripple",
        x: x,
        y: y,
        radius: 12,
        maxRadius: isExact ? 88 : 64,
        color: isExact ? HC.CONFIG.PALETTE.amberGold : HC.CONFIG.PALETTE.emeraldGood,
        life: 0.45,
        maxLife: 0.45
      });
    }
  }

  function spawnJamSparks(x, y) {
    if (!HC.activeState) return;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 140;
      HC.activeState.particles.push({
        kind: "spark",
        x: x,
        y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2.8,
        color: i % 2 === 0 ? HC.CONFIG.PALETTE.dangerCoral : HC.CONFIG.PALETTE.brassLight,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55
      });
    }
  }

  function addPopup(x, y, text, color, durationSec) {
    if (!HC.activeState) return;
    HC.activeState.popups.push({
      x: x,
      y: y,
      text: text,
      color: color || HC.CONFIG.PALETTE.parchment,
      life: durationSec || 1.0,
      maxLife: durationSec || 1.0
    });
  }

  function update(state, dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      if (p.kind === "spark") {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      } else if (p.kind === "ripple") {
        const progress = 1 - p.life / p.maxLife;
        p.radius = 12 + (p.maxRadius - 12) * progress;
      }
    }

    for (let j = state.popups.length - 1; j >= 0; j--) {
      const pop = state.popups[j];
      pop.life -= dt;
      pop.y -= 28 * dt;
      if (pop.life <= 0) {
        state.popups.splice(j, 1);
      }
    }
  }

  function draw(ctx, state) {
    state.particles.forEach(function (p) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === "spark") {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === "ripple") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    state.popups.forEach(function (pop) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "bold 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(7, 19, 16, 0.8)";
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });

    // Subtle spore exposure border pulse when any caliper is enveloped
    const anyExposed = state.calipers && state.calipers.some(function (c) {
      return c.sporeExposed;
    });
    if (anyExposed) {
      ctx.save();
      ctx.strokeStyle = "rgba(197, 123, 255, " + (0.28 + Math.sin(state.elapsedSec * 10) * 0.14) + ")";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, HC.CONFIG.WIDTH - 6, HC.CONFIG.HEIGHT - 6);
      ctx.restore();
    }
  }

  HC.PARTICLES = {
    spawnSortBurst: spawnSortBurst,
    spawnJamSparks: spawnJamSparks,
    addPopup: addPopup,
    update: update,
    draw: draw
  };
})(typeof window !== "undefined" ? window : globalThis);
