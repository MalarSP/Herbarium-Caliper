(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  let audioCtx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!audioCtx && typeof global !== "undefined") {
      const AudioContextCtor = global.AudioContext || global.webkitAudioContext;
      if (AudioContextCtor) {
        audioCtx = new AudioContextCtor();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function setMuted(nextMuted) {
    muted = !!nextMuted;
  }

  function isMuted() {
    return muted;
  }

  function playTone(freq, durationSec, type, gainPeak, freqEnd) {
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (typeof freqEnd === "number") {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  function playCaliperTick(apertureMm) {
    const ratio = (apertureMm - 8) / 34;
    const baseFreq = 520 + ratio * 380;
    playTone(baseFreq, 0.045, "triangle", 0.055, baseFreq * 0.85);
  }

  function playSortSuccess(isExact, streak) {
    const pitchBoost = Math.min(streak, 8) * 28;
    playTone(540 + pitchBoost, 0.14, "sine", 0.09, 680 + pitchBoost);
    if (isExact) {
      setTimeout(function () {
        playTone(880 + pitchBoost, 0.22, "triangle", 0.08, 1060 + pitchBoost);
      }, 65);
    }
  }

  HC.AUDIO = {
    ensureContext: ensureContext,
    setMuted: setMuted,
    isMuted: isMuted,
    playTone: playTone,
    playCaliperTick: playCaliperTick,
    playSortSuccess: playSortSuccess
  };
})(typeof window !== "undefined" ? window : globalThis);
