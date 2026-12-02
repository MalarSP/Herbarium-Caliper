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

  function playJamCollision() {
    playTone(170, 0.19, "sawtooth", 0.09, 78);
    setTimeout(function () {
      playTone(125, 0.18, "square", 0.06, 65);
    }, 45);
  }

  function playSporeWarning() {
    playTone(310, 0.24, "sine", 0.07, 230);
    setTimeout(function () {
      playTone(255, 0.22, "sine", 0.06, 195);
    }, 90);
  }

  function playTideReversal(nextPhase) {
    if (nextPhase === "flood") {
      playTone(220, 0.28, "sine", 0.08, 390);
    } else {
      playTone(390, 0.28, "sine", 0.08, 220);
    }
  }

  function playOutcome(won) {
    if (won) {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (note, idx) {
        setTimeout(function () {
          playTone(note, 0.28, "triangle", 0.09, note * 1.02);
        }, idx * 95);
      });
    } else {
      [293.66, 261.63, 220.0, 164.81].forEach(function (note, idx) {
        setTimeout(function () {
          playTone(note, 0.3, "sawtooth", 0.07, note * 0.92);
        }, idx * 110);
      });
    }
  }

  HC.AUDIO = {
    ensureContext: ensureContext,
    setMuted: setMuted,
    isMuted: isMuted,
    playTone: playTone,
    playCaliperTick: playCaliperTick,
    playSortSuccess: playSortSuccess,
    playJamCollision: playJamCollision,
    playSporeWarning: playSporeWarning,
    playTideReversal: playTideReversal,
    playOutcome: playOutcome
  };
})(typeof window !== "undefined" ? window : globalThis);
