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

  HC.PARTICLES = {
    spawnSortBurst: spawnSortBurst,
    spawnJamSparks: spawnJamSparks
  };
})(typeof window !== "undefined" ? window : globalThis);
