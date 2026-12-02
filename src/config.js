(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  HC.CONFIG = {
    WIDTH: 1280,
    HEIGHT: 720,
    HUD_HEIGHT: 76,
    BOTTOM_BAR_HEIGHT: 84,

    // Millimeter calibration for educational precision measurement
    MIN_APERTURE_MM: 8.0,
    MAX_APERTURE_MM: 42.0,
    FINE_STEP_MM: 0.5,
    COARSE_STEP_MM: 2.0,
    MM_TO_PX: 3.6, // 42 mm -> ~151 px jaw span

    // Caliper mechanics
    CLAMP_DURATION_SEC: 0.24,
    CLAMP_COOLDOWN_SEC: 0.14,
    MAX_INTEGRITY: 100,
    MAX_CONTAMINATION: 100,
    JAM_INTEGRITY_LOSS: 18,
    MISSED_INTEGRITY_LOSS: 10,
    BAD_TOLERANCE_INTEGRITY_LOSS: 12,
    SPORE_ADJUST_CONTAMINATION: 18,
    SPORE_CLAMP_CONTAMINATION: 26,
    SPORE_DRIFT_PASSIVE_CONTAMINATION_PER_SEC: 2.5,

    // Conservatory glass & botanical palette
    PALETTE: {
      bgDeep: "#071411",
      bgMid: "#0d221c",
      glassPane: "rgba(116, 219, 198, 0.06)",
      glassRib: "rgba(212, 162, 89, 0.28)",
      brassLight: "#f0c97d",
      brassBase: "#d4a259",
      brassDark: "#7d5824",
      copper: "#c47147",
      parchment: "#f4ecd8",
      parchmentMuted: "#b9b09a",
      tideFlood: "#4de0c8",
      tideEbb: "#5da9ff",
      tideWarn: "#ffbe5c",
      sporeGlow: "#c57bff",
      sporeCore: "#7f36c9",
      emeraldGood: "#5ae496",
      dangerCoral: "#ff6b6b",
      amberGold: "#ffd166"
    }
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.CONFIG;
  }
})(typeof window !== "undefined" ? window : globalThis);
